import { getMemorySnapshot, logMemory } from '@/utils/memory-monitor.js';

const DEFAULT_MODEL = 'Xenova/multilingual-e5-small';
export const EMBEDDING_DIMENSIONS = 384;

const MAX_CONCURRENT_INFERENCE = Math.max(1, Number(process.env.EMBEDDING_CONCURRENCY) || 1);
const MAX_INFERENCE_QUEUE = Math.max(1, Number(process.env.EMBEDDING_MAX_QUEUE) || 10);
const MAX_SAFE_RSS_MB = Number(process.env.EMBEDDING_MAX_RSS_MB) || 0; // 0 = disabled unless set

export class EmbeddingUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmbeddingUnavailableError';
  }
}

let extractorPromise: Promise<any> | null = null;
let activeInferences = 0;
const waitQueue: Array<{ resolve: () => void; reject: (err: Error) => void }> = [];

function isSemanticEnabled(): boolean {
  return process.env.SEMANTIC_SEARCH_ENABLED !== 'false';
}

function assertSafeMemoryBudget(stage: string): void {
  if (MAX_SAFE_RSS_MB > 0) {
    const snap = getMemorySnapshot();
    if (snap.rssMB >= MAX_SAFE_RSS_MB) {
      throw new EmbeddingUnavailableError(
        `Skipped embedding ${stage}: RSS ${snap.rssMB}MB reached limit ${MAX_SAFE_RSS_MB}MB.`
      );
    }
  }
}

async function acquireInferenceSlot(): Promise<void> {
  if (activeInferences < MAX_CONCURRENT_INFERENCE) {
    activeInferences++;
    return;
  }
  if (waitQueue.length >= MAX_INFERENCE_QUEUE) {
    throw new EmbeddingUnavailableError('Embedding inference queue is full; falling back to keyword search.');
  }
  return new Promise<void>((resolve, reject) => {
    waitQueue.push({ resolve, reject });
  });
}

function releaseInferenceSlot(): void {
  const next = waitQueue.shift();
  if (next) {
    next.resolve();
  } else {
    activeInferences = Math.max(0, activeInferences - 1);
  }
}

/**
 * Lazily loads the quantized multilingual-e5-small ONNX model once and shares
 * the initialization promise across concurrent callers. Resets on failure so
 * subsequent requests can retry safely.
 */
export async function getExtractor(): Promise<any> {
  if (!isSemanticEnabled()) {
    throw new EmbeddingUnavailableError('Semantic search is disabled via SEMANTIC_SEARCH_ENABLED=false.');
  }
  assertSafeMemoryBudget('initialization');

  if (!extractorPromise) {
    const envModel = process.env.EMBEDDING_MODEL;
    const model =
      !envModel || envModel === 'intfloat/multilingual-e5-small'
        ? DEFAULT_MODEL
        : envModel;
    const dtype = (process.env.EMBEDDING_DTYPE || 'q8') as any;

    extractorPromise = (async () => {
      // Dynamic import prevents loading ONNX runtime during server startup or non-AI routes
      const { pipeline } = await import('@huggingface/transformers');
      console.log(`[EmbeddingService] Loading model "${model}" (dtype=${dtype})...`);

      const instance = await pipeline('feature-extraction', model, {
        dtype,
        session_options: {
          intraOpNumThreads: 1,
          interOpNumThreads: 1,
          enableCpuMemArena: false,
          enableMemPattern: false,
        },
      } as any);

      logMemory('embedding_model_ready', { model, dtype: String(dtype) });
      return instance;
    })().catch((err) => {
      // Reset cached promise so failed initialization can be retried safely
      extractorPromise = null;
      throw err;
    });
  }

  return extractorPromise;
}

function validateVector(vector: unknown, expectedDimensions = EMBEDDING_DIMENSIONS): number[] {
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new Error('Embedding model returned an empty or invalid vector.');
  }
  if (vector.length !== expectedDimensions) {
    throw new Error(
      `Expected ${expectedDimensions}-dimensional embedding, received ${vector.length}.`
    );
  }
  for (let i = 0; i < vector.length; i++) {
    if (typeof vector[i] !== 'number' || !Number.isFinite(vector[i])) {
      throw new Error('Embedding vector contains non-finite or non-numeric values.');
    }
  }
  return vector as number[];
}

async function computeEmbedding(prefixedInput: string): Promise<number[]> {
  assertSafeMemoryBudget('inference');
  await acquireInferenceSlot();
  let output: any = null;
  try {
    const extractor = await getExtractor();
    logMemory('embedding_inference_before');
    output = await extractor(prefixedInput, { pooling: 'mean', normalize: true });
    const rawVector = Array.from(output.data as Float32Array);
    logMemory('embedding_inference_after');
    return validateVector(rawVector);
  } finally {
    if (output && typeof output.dispose === 'function') {
      try {
        output.dispose();
      } catch {
        // Ignore disposal errors
      }
    }
    releaseInferenceSlot();
  }
}

/**
 * Generates a 384-d embedding for a stored service description using the E5 `passage:` prefix.
 */
export async function generateDocumentEmbedding(text: string): Promise<number[]> {
  const trimmed = (text ?? '').trim();
  if (!trimmed) {
    throw new Error('Document text for embedding cannot be empty.');
  }
  return computeEmbedding(`passage: ${trimmed}`);
}

/**
 * Generates a 384-d embedding for a user search query using the E5 `query:` prefix.
 */
export async function generateQueryEmbedding(text: string): Promise<number[]> {
  const trimmed = (text ?? '').trim();
  if (!trimmed) {
    throw new Error('Query text for embedding cannot be empty.');
  }
  return computeEmbedding(`query: ${trimmed}`);
}

export function getEmbeddingRuntimeStatus() {
  return {
    initialized: Boolean(extractorPromise),
    activeInferences,
    queuedInferences: waitQueue.length,
    semanticEnabled: isSemanticEnabled(),
  };
}

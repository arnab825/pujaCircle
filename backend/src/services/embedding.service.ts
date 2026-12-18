import { getMemorySnapshot, logMemory } from '@/utils/memory-monitor.js';
import {
  fetchHuggingFaceEmbedding,
  HostedEmbeddingError,
} from '@/services/huggingface-embedding.provider.js';

const DEFAULT_LOCAL_MODEL = 'Xenova/multilingual-e5-small';
export const EMBEDDING_DIMENSIONS = 384;

const MAX_CONCURRENT_INFERENCE = Math.max(1, Number(process.env.EMBEDDING_CONCURRENCY) || 1);
const MAX_INFERENCE_QUEUE = Math.max(1, Number(process.env.EMBEDDING_MAX_QUEUE) || 10);
const MAX_SAFE_RSS_MB = Number(process.env.EMBEDDING_MAX_RSS_MB) || 0;
const MAX_EMBEDDING_CACHE_SIZE = 200;
const EMBEDDING_CACHE_TTL_MS = 15 * 60 * 1000;

export type EmbeddingProviderType = 'local' | 'huggingface';

export class EmbeddingUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmbeddingUnavailableError';
  }
}

let extractorPromise: Promise<any> | null = null;
let activeInferences = 0;
const waitQueue: Array<{ resolve: () => void; reject: (err: Error) => void }> = [];
const embeddingCache = new Map<string, { vector: number[]; timestamp: number }>();

export function getActiveEmbeddingProvider(): EmbeddingProviderType {
  return process.env.EMBEDDING_PROVIDER === 'huggingface' ? 'huggingface' : 'local';
}

function isSemanticEnabled(): boolean {
  return process.env.SEMANTIC_SEARCH_ENABLED !== 'false';
}

function assertSafeMemoryBudget(stage: string): void {
  if (getActiveEmbeddingProvider() === 'local' && MAX_SAFE_RSS_MB > 0) {
    const snap = getMemorySnapshot();
    if (snap.rssMB >= MAX_SAFE_RSS_MB) {
      throw new EmbeddingUnavailableError(
        `Skipped local embedding ${stage}: RSS ${snap.rssMB}MB reached limit ${MAX_SAFE_RSS_MB}MB.`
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
    throw new EmbeddingUnavailableError(
      'Embedding inference queue is full; falling back to keyword search.'
    );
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

function getCachedEmbedding(key: string): number[] | null {
  const entry = embeddingCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > EMBEDDING_CACHE_TTL_MS) {
    embeddingCache.delete(key);
    return null;
  }
  return entry.vector;
}

function setCachedEmbedding(key: string, vector: number[]): void {
  if (embeddingCache.size >= MAX_EMBEDDING_CACHE_SIZE) {
    const oldestKey = embeddingCache.keys().next().value;
    if (oldestKey) embeddingCache.delete(oldestKey);
  }
  embeddingCache.set(key, { vector, timestamp: Date.now() });
}

/**
 * Lazily loads the quantized local ONNX model ONLY when EMBEDDING_PROVIDER=local.
 * Never imported or initialized when EMBEDDING_PROVIDER=huggingface.
 */
async function getLocalExtractor(): Promise<any> {
  assertSafeMemoryBudget('initialization');

  if (!extractorPromise) {
    const envModel = process.env.EMBEDDING_MODEL;
    const model =
      !envModel || envModel === 'intfloat/multilingual-e5-small'
        ? DEFAULT_LOCAL_MODEL
        : envModel;
    const dtype = (process.env.EMBEDDING_DTYPE || 'q8') as any;

    extractorPromise = (async () => {
      const { pipeline } = await import('@huggingface/transformers');
      console.log(`[EmbeddingService] Loading local model "${model}" (dtype=${dtype})...`);

      const instance = await pipeline('feature-extraction', model, {
        dtype,
        session_options: {
          intraOpNumThreads: 1,
          interOpNumThreads: 1,
          enableCpuMemArena: false,
          enableMemPattern: false,
        },
      } as any);

      logMemory('embedding_model_ready', { provider: 'local', model, dtype: String(dtype) });
      return instance;
    })().catch((err) => {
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

async function computeLocalEmbedding(prefixedInput: string): Promise<number[]> {
  let output: any = null;
  try {
    const extractor = await getLocalExtractor();
    output = await extractor(prefixedInput, { pooling: 'mean', normalize: true });
    const rawVector = Array.from(output.data as Float32Array);
    return validateVector(rawVector);
  } finally {
    if (output && typeof output.dispose === 'function') {
      try {
        output.dispose();
      } catch {
        // Ignore tensor disposal errors
      }
    }
  }
}

async function computeEmbedding(prefixedInput: string): Promise<number[]> {
  if (!isSemanticEnabled()) {
    throw new EmbeddingUnavailableError('Semantic search is disabled via SEMANTIC_SEARCH_ENABLED=false.');
  }

  const provider = getActiveEmbeddingProvider();
  const modelKey =
    provider === 'huggingface'
      ? process.env.HF_EMBEDDING_MODEL || 'intfloat/multilingual-e5-small'
      : process.env.EMBEDDING_MODEL || DEFAULT_LOCAL_MODEL;
  const cacheKey = `${provider}:${modelKey}:${prefixedInput}`;

  const cached = getCachedEmbedding(cacheKey);
  if (cached) {
    return cached;
  }

  assertSafeMemoryBudget('inference');
  await acquireInferenceSlot();

  try {
    logMemory('embedding_inference_before', { provider });
    let vector: number[];

    if (provider === 'huggingface') {
      try {
        vector = await fetchHuggingFaceEmbedding(prefixedInput);
      } catch (err) {
        if (err instanceof HostedEmbeddingError) {
          throw new EmbeddingUnavailableError(err.message);
        }
        throw new EmbeddingUnavailableError('Hosted embedding inference failed.');
      }
    } else {
      vector = await computeLocalEmbedding(prefixedInput);
    }

    logMemory('embedding_inference_after', { provider });
    setCachedEmbedding(cacheKey, vector);
    return vector;
  } finally {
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
    provider: getActiveEmbeddingProvider(),
    localModelInitialized: Boolean(extractorPromise),
    activeInferences,
    queuedInferences: waitQueue.length,
    cacheSize: embeddingCache.size,
    semanticEnabled: isSemanticEnabled(),
  };
}

export function clearEmbeddingCache(): void {
  embeddingCache.clear();
}

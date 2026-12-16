import { pipeline } from '@huggingface/transformers';

const DEFAULT_MODEL = 'Xenova/multilingual-e5-small';
export const EMBEDDING_DIMENSIONS = 384;

let extractorPromise: Promise<any> | null = null;

async function getExtractor() {
  if (!extractorPromise) {
    const envModel = process.env.EMBEDDING_MODEL;
    const model =
      !envModel || envModel === 'intfloat/multilingual-e5-small'
        ? DEFAULT_MODEL
        : envModel;
    console.log(`[EmbeddingService] Loading local model "${model}" (first run downloads ~120MB)...`);
    extractorPromise = pipeline('feature-extraction', model, {
      progress_callback: (info: any) => {
        if (info?.status === 'progress' && typeof info.progress === 'number') {
          process.stdout.write(`\r[EmbeddingService] Downloading ${info.file}: ${Math.round(info.progress)}%`);
        } else if (info?.status === 'ready') {
          console.log('\n[EmbeddingService] Model loaded and ready.');
        }
      },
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
  const extractor = await getExtractor();
  const output = await extractor(prefixedInput, { pooling: 'mean', normalize: true });
  const rawVector = Array.from(output.data as Float32Array);
  return validateVector(rawVector);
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

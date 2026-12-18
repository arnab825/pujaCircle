export const HF_ROUTER_BASE_URL = 'https://router.huggingface.co/hf-inference/models';
export const EXPECTED_EMBEDDING_DIMENSIONS = 384;
const CREDITS_COOLDOWN_MS = 5 * 60 * 1000;
let cooldownUntil = 0;

export function resetHostedEmbeddingCooldown(): void {
  cooldownUntil = 0;
}

export class HostedEmbeddingError extends Error {
  readonly statusCode?: number;
  readonly retryable: boolean;

  constructor(message: string, options?: { statusCode?: number; retryable?: boolean }) {
    super(message);
    this.name = 'HostedEmbeddingError';
    this.statusCode = options?.statusCode;
    this.retryable = options?.retryable ?? false;
  }
}

export interface HostedEmbeddingOptions {
  token?: string;
  endpoint?: string;
  model?: string;
  timeoutMs?: number;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
}

/**
 * L2-normalizes a vector so cosine distance in pgvector matches E5 normalize=true.
 */
export function l2Normalize(vector: number[]): number[] {
  let sumSq = 0;
  for (let i = 0; i < vector.length; i++) {
    sumSq += vector[i] * vector[i];
  }
  const norm = Math.sqrt(sumSq);
  if (!Number.isFinite(norm) || norm === 0) {
    return vector;
  }
  return vector.map((v) => v / norm);
}

/**
 * Extracts and validates a 384-d finite float vector from HF feature-extraction output.
 * Supports both sentence-level 1D `[384]` and token-level 2D `[tokens][384]` (mean-pooled).
 */
export function parseFeatureExtractionOutput(
  payload: unknown,
  expectedDim = EXPECTED_EMBEDDING_DIMENSIONS
): number[] {
  if (!Array.isArray(payload) || payload.length === 0) {
    throw new HostedEmbeddingError('Malformed embedding response: expected non-empty array.');
  }

  let vector: number[];

  if (typeof payload[0] === 'number') {
    vector = payload as number[];
  } else if (Array.isArray(payload[0])) {
    // Handle nested batch [[384]] or token matrix [[...384], ...]
    const rows = payload as unknown[];
    if (rows.length === 1 && Array.isArray(rows[0]) && typeof (rows[0] as any)[0] === 'number') {
      vector = rows[0] as number[];
    } else if (rows.length > 0 && typeof (rows[0] as any)[0] === 'number') {
      // Mean-pool token embeddings across sequence length
      const tokenCount = rows.length;
      const firstLen = (rows[0] as number[]).length;
      const pooled = new Array<number>(firstLen).fill(0);
      for (const row of rows) {
        if (!Array.isArray(row) || row.length !== firstLen) {
          throw new HostedEmbeddingError('Malformed token embedding matrix in response.');
        }
        for (let j = 0; j < firstLen; j++) {
          const val = row[j];
          if (typeof val !== 'number' || !Number.isFinite(val)) {
            throw new HostedEmbeddingError('Embedding response contains non-finite values.');
          }
          pooled[j] += val / tokenCount;
        }
      }
      vector = pooled;
    } else {
      throw new HostedEmbeddingError('Unsupported nested array shape in embedding response.');
    }
  } else {
    throw new HostedEmbeddingError('Malformed embedding response element type.');
  }

  if (vector.length !== expectedDim) {
    throw new HostedEmbeddingError(
      `Expected ${expectedDim}-dimensional embedding, received ${vector.length}.`
    );
  }

  for (let i = 0; i < vector.length; i++) {
    if (typeof vector[i] !== 'number' || !Number.isFinite(vector[i])) {
      throw new HostedEmbeddingError('Embedding vector contains non-finite or non-numeric values.');
    }
  }

  return l2Normalize(vector);
}

function computeBackoffMs(attempt: number, retryAfterHeader?: string | null): number {
  if (retryAfterHeader) {
    const secs = Number(retryAfterHeader);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(secs * 1000, 10_000);
    }
  }
  const base = 300 * Math.pow(2, attempt);
  const jitter = Math.floor(Math.random() * 150);
  return Math.min(base + jitter, 5000);
}

/**
 * Generates a 384-d L2-normalized embedding via Hugging Face's supported Router
 * feature-extraction endpoint (`router.huggingface.co/hf-inference/models/...`).
 */
export async function fetchHuggingFaceEmbedding(
  prefixedInput: string,
  options: HostedEmbeddingOptions = {}
): Promise<number[]> {
  const customEndpoint = (options.endpoint ?? process.env.HF_EMBEDDING_ENDPOINT ?? '').trim();
  const token = (options.token ?? process.env.HF_TOKEN ?? '').trim();
  if (!customEndpoint && !token) {
    throw new HostedEmbeddingError('HF_TOKEN is not configured for hosted embedding inference.', {
      retryable: false,
    });
  }

  if (!options.fetchImpl && Date.now() < cooldownUntil) {
    throw new HostedEmbeddingError(
      'Hugging Face hosted inference temporarily paused after HTTP 402 (credits exhausted).',
      { statusCode: 402, retryable: false }
    );
  }

  const model = (
    options.model ??
    process.env.HF_EMBEDDING_MODEL ??
    'intfloat/multilingual-e5-small'
  ).trim();
  const timeoutMs =
    options.timeoutMs ?? (Number(process.env.HF_EMBEDDING_TIMEOUT_MS) || 20000);
  const maxRetries =
    options.maxRetries ??
    (process.env.HF_EMBEDDING_MAX_RETRIES !== undefined
      ? Number(process.env.HF_EMBEDDING_MAX_RETRIES)
      : 2);
  const fetchFn = options.fetchImpl ?? fetch;

  const modelPath = model
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const endpoint = customEndpoint || `${HF_ROUTER_BASE_URL}/${modelPath}/pipeline/feature-extraction`;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let lastError: HostedEmbeddingError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetchFn(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ inputs: prefixedInput }),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (response.status === 401 || response.status === 402 || response.status === 403) {
        if (response.status === 402 && !options.fetchImpl) {
          cooldownUntil = Date.now() + CREDITS_COOLDOWN_MS;
        }
        throw new HostedEmbeddingError(
          response.status === 402
            ? 'Hugging Face Inference Provider credits exhausted (HTTP 402).'
            : `Hugging Face authentication failed (HTTP ${response.status}).`,
          { statusCode: response.status, retryable: false }
        );
      }

      if (response.status === 429 || response.status >= 500) {
        const retryAfter = response.headers?.get?.('retry-after');
        const err = new HostedEmbeddingError(
          `Hugging Face hosted inference unavailable (HTTP ${response.status}).`,
          { statusCode: response.status, retryable: true }
        );
        lastError = err;
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, computeBackoffMs(attempt, retryAfter)));
          continue;
        }
        throw err;
      }

      if (!response.ok) {
        throw new HostedEmbeddingError(
          `Hugging Face hosted inference rejected request (HTTP ${response.status}).`,
          { statusCode: response.status, retryable: false }
        );
      }

      const json = await response.json();
      return parseFeatureExtractionOutput(json, EXPECTED_EMBEDDING_DIMENSIONS);
    } catch (err: any) {
      if (err instanceof HostedEmbeddingError && !err.retryable) {
        throw err;
      }
      const isTimeoutOrAbort = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      const wrapped =
        err instanceof HostedEmbeddingError
          ? err
          : new HostedEmbeddingError(
              isTimeoutOrAbort
                ? `Hugging Face hosted inference timed out after ${timeoutMs}ms.`
                : `Hugging Face hosted inference network error: ${err?.message || 'unknown'}`,
              { retryable: true }
            );
      lastError = wrapped;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, computeBackoffMs(attempt)));
        continue;
      }
      throw wrapped;
    }
  }

  throw lastError ?? new HostedEmbeddingError('Hosted embedding inference failed.');
}

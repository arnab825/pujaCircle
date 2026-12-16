import 'dotenv/config';
import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { priestServices, pujaCatalog } from '@/models/index.js';
import { buildServiceEmbeddingText } from '@/utils/embedding-text.js';
import { generateDocumentEmbedding } from '@/services/embedding.service.js';

const BATCH_SIZE = 10;
const MAX_RETRIES = 2;
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'intfloat/multilingual-e5-small';

function hashText(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

async function withRetry<T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

export async function runEmbeddingBackfill(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? process.argv.includes('--dry-run');
  console.log(`[EmbeddingBackfill] Starting (dryRun=${dryRun}, model=${EMBEDDING_MODEL})...`);

  const rows = await db
    .select({
      service: priestServices,
      catalog: pujaCatalog,
    })
    .from(priestServices)
    .leftJoin(pujaCatalog, eq(priestServices.pujaCatalogId, pujaCatalog.id))
    .where(eq(priestServices.isActive, true));

  let succeeded = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);

    for (const { service, catalog } of batch) {
      try {
        const text = buildServiceEmbeddingText(service, catalog);
        if (!text) {
          skipped++;
          continue;
        }

        const contentHash = hashText(text);
        if (
          service.embedding &&
          service.embeddingModel === EMBEDDING_MODEL &&
          service.embeddingContentHash === contentHash
        ) {
          skipped++;
          continue;
        }

        if (dryRun) {
          console.log(`[DryRun] Would embed service ${service.id} (${service.serviceName})`);
          succeeded++;
          continue;
        }

        const vector = await withRetry(() => generateDocumentEmbedding(text));
        await db
          .update(priestServices)
          .set({
            embedding: vector,
            embeddingModel: EMBEDDING_MODEL,
            embeddingContentHash: contentHash,
          })
          .where(eq(priestServices.id, service.id));

        succeeded++;
      } catch (err) {
        failed++;
        console.error(`[EmbeddingBackfill] Failed for service ${service.id}:`, err instanceof Error ? err.message : err);
      }
    }
  }

  console.log(
    `[EmbeddingBackfill] Done. Succeeded: ${succeeded}, Skipped: ${skipped}, Failed: ${failed}`
  );
  return { succeeded, skipped, failed };
}

// Execute when run directly
if (process.argv[1]?.includes('generate-service-embeddings')) {
  runEmbeddingBackfill()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[EmbeddingBackfill] Fatal error:', err);
      process.exit(1);
    });
}

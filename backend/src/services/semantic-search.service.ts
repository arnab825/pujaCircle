import { and, eq, isNotNull, sql } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { priestServices } from '@/models/index.js';

export interface SemanticServiceMatch {
  priestServiceId: string;
  priestId: string;
  serviceName: string;
  category: string;
  price: number;
  pujaCatalogId: string | null;
  distance: number;
  /** Cosine similarity in [0, 1], computed as (1 - cosine_distance). */
  similarity: number;
}

export interface SemanticSearchOptions {
  limit?: number;
  minSimilarity?: number;
}

const DEFAULT_LIMIT = 20;
const DEFAULT_MIN_SIMILARITY = Number(process.env.SEMANTIC_MIN_SIMILARITY) || 0.45;

/**
 * Searches active priest_services using pgvector cosine distance (<=>).
 * Excludes NULL embeddings, prevents SQL injection via parameterized vector literal,
 * and filters out matches below minSimilarity.
 */
export async function searchSemanticServices(
  queryEmbedding: number[],
  options: SemanticSearchOptions = {}
): Promise<SemanticServiceMatch[]> {
  if (!Array.isArray(queryEmbedding) || queryEmbedding.length === 0) {
    return [];
  }
  for (let i = 0; i < queryEmbedding.length; i++) {
    if (typeof queryEmbedding[i] !== 'number' || !Number.isFinite(queryEmbedding[i])) {
      throw new Error('Query embedding contains invalid or non-finite numbers.');
    }
  }

  const limit = Math.max(1, Math.min(options.limit ?? DEFAULT_LIMIT, 100));
  const minSimilarity = options.minSimilarity ?? DEFAULT_MIN_SIMILARITY;
  const vectorLiteral = `[${queryEmbedding.join(',')}]`;

  const distanceExpr = sql<number>`(${priestServices.embedding} <=> ${vectorLiteral}::vector)`;

  const rows = await db
    .select({
      priestServiceId: priestServices.id,
      priestId: priestServices.priestId,
      serviceName: priestServices.serviceName,
      category: priestServices.category,
      price: priestServices.price,
      pujaCatalogId: priestServices.pujaCatalogId,
      distance: distanceExpr,
    })
    .from(priestServices)
    .where(and(eq(priestServices.isActive, true), isNotNull(priestServices.embedding)))
    .orderBy(distanceExpr)
    .limit(limit);

  return rows
    .map((row) => {
      const distance = Number(row.distance);
      const similarity = Math.max(0, Math.min(1, 1 - distance));
      return {
        priestServiceId: row.priestServiceId,
        priestId: row.priestId,
        serviceName: row.serviceName,
        category: row.category,
        price: row.price,
        pujaCatalogId: row.pujaCatalogId,
        distance,
        similarity,
      };
    })
    .filter((item) => item.similarity >= minSimilarity);
}

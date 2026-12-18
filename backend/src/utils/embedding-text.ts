import { getCeremonyEmbeddingAliases } from '@/services/search-normalization.service.js';

export interface EmbeddingServiceInput {
  serviceName: string;
  category?: string | null;
  samagriList?: string[] | null;
}

export interface EmbeddingCatalogInput {
  name?: string | null;
  description?: string | null;
  deity?: string | null;
  category?: string | null;
  intentTags?: string[] | null;
  samagriList?: string[] | null;
}

function uniqueClean(items: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const trimmed = (item ?? '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

/**
 * Builds clean, descriptive text for a priest service (and optional puja catalog entry)
 * suitable for generating semantic search embeddings.
 */
export function buildServiceEmbeddingText(
  service: EmbeddingServiceInput,
  catalog?: EmbeddingCatalogInput | null
): string {
  const parts: string[] = [];

  const serviceName = (service.serviceName ?? '').trim();
  const catalogName = (catalog?.name ?? '').trim();

  if (serviceName) {
    parts.push(`Service: ${serviceName}`);
  }
  if (catalogName && catalogName.toLowerCase() !== serviceName.toLowerCase()) {
    parts.push(`Catalog: ${catalogName}`);
  }

  const serviceCategory = (service.category ?? '').trim();
  const catalogCategory = (catalog?.category ?? '').trim();
  const effectiveCategory =
    (!serviceCategory || serviceCategory.toLowerCase() === 'general') && catalogCategory
      ? catalogCategory
      : serviceCategory || catalogCategory;

  if (effectiveCategory) {
    parts.push(`Category: ${effectiveCategory}`);
  }

  const deity = (catalog?.deity ?? '').trim();
  if (deity) {
    parts.push(`Deity: ${deity}`);
  }

  const description = (catalog?.description ?? '').trim();
  if (description) {
    parts.push(`Description: ${description}`);
  }

  const tags = uniqueClean(catalog?.intentTags ?? []);
  if (tags.length > 0) {
    parts.push(`Intent Tags: ${tags.join(', ')}`);
  }

  const materials = uniqueClean([
    ...(service.samagriList ?? []),
    ...(catalog?.samagriList ?? []),
  ]);
  if (materials.length > 0) {
    parts.push(`Samagri: ${materials.join(', ')}`);
  }

  // Enrich with multilingual (Bengali + Romanized Bengali) ceremony aliases for cross-lingual E5 retrieval
  const aliases = uniqueClean([
    ...getCeremonyEmbeddingAliases(serviceName),
    ...getCeremonyEmbeddingAliases(catalogName),
  ]);
  if (aliases.length > 0) {
    parts.push(`Aliases: ${aliases.join(', ')}`);
  }

  return parts.join(' | ');
}

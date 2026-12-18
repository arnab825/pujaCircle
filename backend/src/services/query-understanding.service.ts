import { eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { pujaCatalog } from '@/models/index.js';
import { PriestFilterParams } from '@/schemas/priest.schema.js';
import {
  normalizeSearchText,
  stripStructuredPhrases,
  LANGUAGE_ALIASES,
  CEREMONY_ALIASES,
  LOCATION_ALIASES,
  MONTHS,
} from '@/services/search-normalization.service.js';

export interface UnderstoodPreference {
  key: 'language' | 'ceremony' | 'pincode' | 'location' | 'maxPrice' | 'minExperience' | 'date';
  label: string;
  value: string | number;
}

export interface SearchIntent extends PriestFilterParams {
  understoodPreferences: UnderstoodPreference[];
  normalizedQuery?: string;
}

interface CatalogSummary {
  id: string;
  name: string;
  deity: string;
  category: string;
  intentTags: string[];
}

let catalogCache: { items: CatalogSummary[]; timestamp: number } | null = null;
const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000;

async function getActiveCatalog(): Promise<CatalogSummary[]> {
  if (catalogCache && Date.now() - catalogCache.timestamp < CATALOG_CACHE_TTL_MS) {
    return catalogCache.items;
  }
  const items = await db
    .select({
      id: pujaCatalog.id,
      name: pujaCatalog.name,
      deity: pujaCatalog.deity,
      category: pujaCatalog.category,
      intentTags: pujaCatalog.intentTags,
    })
    .from(pujaCatalog)
    .where(eq(pujaCatalog.isActive, true));

  catalogCache = { items, timestamp: Date.now() };
  return items;
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

/**
 * [SERVICE] Query Understanding Service
 * Parses natural-language queries (English, Bengali, Romanized Bengali) into a canonical
 * SearchIntent, resolving catalog ceremonies while keeping explicit filter params authoritative.
 */
export class QueryUnderstandingService {
  async understand(params: PriestFilterParams = {}): Promise<SearchIntent> {
    const rawQuery = (params.q || params.searchQuery || '').trim();
    const understood: UnderstoodPreference[] = [];
    const matchedPhrases: string[] = [];

    let inferredLanguage: string | undefined;
    let inferredCeremony: string | undefined;
    let inferredCatalogId: string | undefined;
    let inferredPincode: string | undefined;
    let inferredLocation: string | undefined;
    let inferredMaxPrice: number | undefined;
    let inferredMinExp: number | undefined;
    let inferredDate: string | undefined;
    let semanticQuery = params.semanticQuery?.trim() || undefined;

    if (rawQuery) {
      const normalized = normalizeSearchText(rawQuery);

      // 1. Language extraction (EN / BN / Romanized BN)
      for (const entry of LANGUAGE_ALIASES) {
        const hit = entry.patterns.find((p) => normalized.includes(p));
        if (hit) {
          inferredLanguage = entry.canonical;
          matchedPhrases.push(hit);
          understood.push({ key: 'language', label: 'Language', value: entry.canonical });
          break;
        }
      }

      // 2. Ceremony extraction (against aliases + active pujaCatalog)
      const catalog = await getActiveCatalog();
      for (const entry of CEREMONY_ALIASES) {
        const hit = entry.patterns.find((p) => normalized.includes(p));
        if (hit) {
          inferredCeremony = entry.canonical;
          matchedPhrases.push(hit);
          const catMatch = catalog.find(
            (c) => c.name.toLowerCase() === entry.canonical.toLowerCase()
          );
          if (catMatch) inferredCatalogId = catMatch.id;
          understood.push({ key: 'ceremony', label: 'Ceremony', value: entry.canonical });
          break;
        }
      }

      if (!inferredCeremony) {
        const sortedCatalog = [...catalog].sort((a, b) => b.name.length - a.name.length);
        const catHit = sortedCatalog.find((c) => normalized.includes(c.name.toLowerCase()));
        if (catHit) {
          inferredCeremony = catHit.name;
          inferredCatalogId = catHit.id;
          matchedPhrases.push(catHit.name.toLowerCase());
          understood.push({ key: 'ceremony', label: 'Ceremony', value: catHit.name });
        }
      }

      // 3. Location / Pincode extraction
      const pincodeMatch = normalized.match(/\b\d{6}\b/);
      if (pincodeMatch) {
        inferredPincode = pincodeMatch[0];
        matchedPhrases.push(pincodeMatch[0]);
        understood.push({ key: 'pincode', label: 'Pincode', value: pincodeMatch[0] });
      } else {
        for (const loc of LOCATION_ALIASES) {
          const hit = loc.patterns.find((p) => normalized.includes(p));
          if (hit) {
            inferredLocation = loc.canonical;
            matchedPhrases.push(hit);
            understood.push({ key: 'location', label: 'Location', value: loc.canonical });
            break;
          }
        }
        // Fuzzy ASCII fallback for slight misspellings (e.g. "jadavpr")
        if (!inferredLocation) {
          const asciiWords = normalized.split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
          for (const loc of LOCATION_ALIASES) {
            const target = loc.canonical.toLowerCase();
            if (target.length < 5 || target.includes(' ')) continue;
            const maxDist = target.length >= 8 ? 2 : 1;
            const fuzzyWord = asciiWords.find((w) => editDistance(w, target) <= maxDist);
            if (fuzzyWord) {
              inferredLocation = loc.canonical;
              matchedPhrases.push(fuzzyWord);
              understood.push({ key: 'location', label: 'Location', value: loc.canonical });
              break;
            }
          }
        }
      }

      // 4. Budget extraction (EN / BN / Romanized BN)
      const budgetMatch =
        normalized.match(
          /(?:under|below|within|max(?:imum)?|up\s*to|budget(?:\s*is)?|moddhe|niche|kom)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/
        ) ||
        normalized.match(/([\d,]+)\s*(?:taka|takar|টাকা|টাকার)(?:\s*(?:moddhe|niche|kom|মধ্যে|নিচে))?/) ||
        normalized.match(/₹\s*([\d,]+)/);

      if (budgetMatch) {
        const amount = Number(budgetMatch[1].replace(/,/g, ''));
        if (!Number.isNaN(amount) && amount > 0) {
          inferredMaxPrice = amount;
          understood.push({ key: 'maxPrice', label: 'Max Budget', value: amount });
        }
      }

      // 5. Experience extraction
      const expMatch = normalized.match(/\b(\d{1,2})\s*\+?\s*(?:years?|yrs?|bochor)\b/);
      if (expMatch) {
        const yrs = Number(expMatch[1]);
        if (!Number.isNaN(yrs) && yrs > 0 && yrs <= 80) {
          inferredMinExp = yrs;
          understood.push({ key: 'minExperience', label: 'Min Experience', value: `${yrs}+ yrs` });
        }
      }

      // 6. Date extraction
      const isoDateMatch = normalized.match(/\b(\d{4}-\d{2}-\d{2})\b/);
      const textDateMatch = normalized.match(/\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/);
      if (isoDateMatch) {
        if (!Number.isNaN(new Date(isoDateMatch[1]).getTime())) {
          inferredDate = isoDateMatch[1];
          understood.push({ key: 'date', label: 'Date', value: isoDateMatch[1] });
        }
      } else if (textDateMatch && MONTHS[textDateMatch[2]]) {
        const iso = `${textDateMatch[3]}-${MONTHS[textDateMatch[2]]}-${textDateMatch[1].padStart(2, '0')}`;
        if (!Number.isNaN(new Date(iso).getTime())) {
          inferredDate = iso;
          understood.push({ key: 'date', label: 'Date', value: iso });
        }
      }

      // 7. Semantic residual query
      if (!semanticQuery) {
        const residual = stripStructuredPhrases(normalized, matchedPhrases);
        if (residual.length >= 2) {
          semanticQuery = residual;
        } else if (inferredCeremony) {
          // If only a ceremony was extracted, allow semantic search to boost related rituals
          semanticQuery = inferredCeremony;
        }
      }
    }

    // Explicit parameters always take precedence over inferred ones
    const explicitLang =
      params.preferredLanguage?.trim() ||
      (params.language && params.language.toLowerCase() !== 'all' ? params.language.trim() : undefined);

    return {
      ...params,
      q: rawQuery || undefined,
      // Only keep keyword searchQuery if user did not get structured/semantic extraction, or if explicitly provided without q
      searchQuery: params.searchQuery?.trim() || (understood.length === 0 && rawQuery ? rawQuery : undefined),
      semanticQuery,
      catalogId: params.catalogId?.trim() || inferredCatalogId,
      serviceName: params.serviceName?.trim() || inferredCeremony,
      language: explicitLang || inferredLanguage,
      preferredLanguage: explicitLang || inferredLanguage,
      pincode: params.pincode?.trim() || inferredPincode,
      locality: params.locality?.trim() || undefined,
      serviceArea: params.serviceArea?.trim() || inferredLocation,
      maxPrice: params.maxPrice !== undefined ? params.maxPrice : inferredMaxPrice,
      minExperience: params.minExperience !== undefined ? params.minExperience : inferredMinExp,
      date: params.date?.trim() || inferredDate,
      understoodPreferences: understood,
      normalizedQuery: rawQuery ? normalizeSearchText(rawQuery) : undefined,
    };
  }
}

export const queryUnderstandingService = new QueryUnderstandingService();

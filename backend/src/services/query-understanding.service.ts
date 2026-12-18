import { eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { pujaCatalog, priestProfiles } from '@/models/index.js';
import { PriestFilterParams } from '@/schemas/priest.schema.js';
import {
  SearchIntent,
  SearchIntentSchema,
  UnderstoodPreference,
  FieldConfidenceStatus,
  AvailabilityPreference,
} from '@/schemas/search-intent.schema.js';
import {
  detectQueryLanguages,
  normalizeSearchText,
  stripStructuredPhrases,
  LANGUAGE_ALIASES,
  CEREMONY_ALIASES,
  LOCATION_ALIASES,
  MONTHS,
} from '@/services/search-normalization.service.js';

export type { UnderstoodPreference, SearchIntent };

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
  try {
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
  } catch {
    // Graceful fallback when running unit tests without a live DB connection
    return [];
  }
}

let serviceLocationsCache: { items: string[]; timestamp: number } | null = null;

async function getKnownServiceLocations(): Promise<string[]> {
  if (serviceLocationsCache && Date.now() - serviceLocationsCache.timestamp < CATALOG_CACHE_TTL_MS) {
    return serviceLocationsCache.items;
  }
  try {
    const rows = await db
      .select({ city: priestProfiles.city, serviceAreas: priestProfiles.serviceAreas })
      .from(priestProfiles)
      .where(eq(priestProfiles.approvalStatus, 'APPROVED'));

    const set = new Set<string>();
    for (const r of rows) {
      if (r.city?.trim()) set.add(r.city.trim());
      if (Array.isArray(r.serviceAreas)) {
        for (const a of r.serviceAreas) {
          const clean = String(a).replace(/^\d{6}\s*[-–—]?\s*/, '').trim();
          if (clean.length >= 3) set.add(clean);
        }
      }
    }
    const items = Array.from(set).sort((a, b) => b.length - a.length);
    serviceLocationsCache = { items, timestamp: Date.now() };
    return items;
  } catch {
    return [];
  }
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

const CORRECTION_SPLIT_REGEX = /\b(?:actually|instead|rather|sorry)\b|বরং|আসলে/i;

/**
 * [SERVICE] Multilingual Query Understanding Engine
 * Parses English, Bengali script, Romanized Bengali, and mixed queries into a
 * canonical, Zod-validated SearchIntent with confidence tracking & clarification support.
 */
export class QueryUnderstandingService {
  async understandQuery(rawQueryInput: string): Promise<SearchIntent> {
    const originalQuery = rawQueryInput || '';
    const { detectedLanguages, isMixedLanguage } = detectQueryLanguages(originalQuery);
    const normalizedQuery = normalizeSearchText(originalQuery);

    // Handle self-correction clauses (e.g. "Search near Salt Lake. Actually, search near Howrah.")
    const correctionParts = normalizedQuery
      .split(CORRECTION_SPLIT_REGEX)
      .map((s) => s.trim())
      .filter(Boolean);
    const effectiveText =
      correctionParts.length > 1
        ? correctionParts[correctionParts.length - 1]
        : normalizedQuery;

    const understood: UnderstoodPreference[] = [];
    const matchedPhrases: string[] = [];

    let catalogId: string | undefined;
    let ceremonyName: string | undefined;
    let ceremonyStatus: FieldConfidenceStatus = 'missing';

    let priestLanguage: string | undefined;
    let languageStatus: FieldConfidenceStatus = 'missing';

    let area: string | undefined;
    let city: string | undefined;
    let district: string | undefined;
    let state: string | undefined;
    let pincode: string | undefined;
    let locationStatus: FieldConfidenceStatus = 'missing';
    let useSavedHomeAddress = false;

    let maxBudget: number | undefined;
    let budgetStatus: FieldConfidenceStatus = 'missing';

    let minExperience: number | undefined;
    let expStatus: FieldConfidenceStatus = 'missing';

    let preferredDate: string | undefined;
    let dateStatus: FieldConfidenceStatus = 'missing';

    let availabilityPreference: AvailabilityPreference | undefined;
    let availabilityStatus: FieldConfidenceStatus = 'missing';

    const additionalRequirements: string[] = [];
    let needsClarification = false;
    let clarificationPrompt: string | undefined;
    let clarificationOptions: Array<{ label: string; field: string; value: string }> | undefined;

    if (effectiveText) {
      // 1. Priest Language Preference (NEVER inferred from query script/language)
      const matchedLangs: string[] = [];
      for (const entry of LANGUAGE_ALIASES) {
        const hit = entry.patterns.find((p) => effectiveText.includes(p));
        if (hit) {
          matchedLangs.push(entry.canonical);
          matchedPhrases.push(hit);
        }
      }
      if (matchedLangs.length === 1) {
        priestLanguage = matchedLangs[0];
        languageStatus = 'detected';
        understood.push({
          key: 'language',
          label: 'Language',
          value: priestLanguage,
          status: 'detected',
        });
      } else if (matchedLangs.length > 1) {
        needsClarification = true;
        clarificationPrompt = `Did you prefer a ${matchedLangs.join(' or ')}-speaking priest?`;
        clarificationOptions = matchedLangs.map((lang) => ({
          label: lang,
          field: 'priestLanguage',
          value: lang,
        }));
      }

      // 2. Ceremony / Catalog Matching (ignore generic "any puja" / "যেকোনো পূজা")
      const isAnyPuja =
        /\bany\s+(?:puja|pujo|ceremony)\b/.test(effectiveText) ||
        /যেকোনো\s*(?:পূজা|পুজো)/.test(effectiveText);

      if (!isAnyPuja) {
        const catalog = await getActiveCatalog();
        for (const entry of CEREMONY_ALIASES) {
          const hit = entry.patterns.find((p) => effectiveText.includes(p));
          if (hit) {
            ceremonyName = entry.canonical;
            ceremonyStatus = 'detected';
            matchedPhrases.push(hit);
            const catMatch = catalog.find(
              (c) => c.name.toLowerCase() === entry.canonical.toLowerCase()
            );
            if (catMatch) catalogId = catMatch.id;
            understood.push({
              key: 'ceremony',
              label: 'Ceremony',
              value: ceremonyName,
              status: 'detected',
            });
            break;
          }
        }

        if (!ceremonyName && catalog.length > 0) {
          const sortedCatalog = [...catalog].sort((a, b) => b.name.length - a.name.length);
          const catHit = sortedCatalog.find((c) => effectiveText.includes(c.name.toLowerCase()));
          if (catHit) {
            ceremonyName = catHit.name;
            catalogId = catHit.id;
            ceremonyStatus = 'detected';
            matchedPhrases.push(catHit.name.toLowerCase());
            understood.push({
              key: 'ceremony',
              label: 'Ceremony',
              value: ceremonyName,
              status: 'detected',
            });
          }
        }
      }

      // 3. Location Extraction (PIN -> Home Address -> Alias -> Fuzzy)
      const pincodeMatch = effectiveText.match(/\b\d{6}\b/);
      if (pincodeMatch) {
        pincode = pincodeMatch[0];
        locationStatus = 'detected';
        matchedPhrases.push(pincodeMatch[0]);
        understood.push({
          key: 'pincode',
          label: 'Pincode',
          value: pincode,
          status: 'detected',
        });
      } else if (
        /\b(?:my\s+home|near\s+home|amar\s+bari|barir\s+kache)\b/.test(effectiveText) ||
        /আমার\s*(?:বাড়ি|বাড়ির\s*কাছে|বাসা)/.test(effectiveText)
      ) {
        useSavedHomeAddress = true;
        locationStatus = 'inferred';
        understood.push({
          key: 'homeAddress',
          label: 'Location',
          value: 'Saved Home Address',
          status: 'inferred',
        });
      } else {
        const matchedLocs: Array<(typeof LOCATION_ALIASES)[number]> = [];
        for (const loc of LOCATION_ALIASES) {
          const hit = loc.patterns.find((p) => effectiveText.includes(p));
          if (hit) {
            matchedLocs.push(loc);
            matchedPhrases.push(hit);
          }
        }

        if (matchedLocs.length === 1) {
          const loc = matchedLocs[0];
          if (loc.type === 'area') area = loc.canonical;
          if (loc.city) city = loc.city;
          if (loc.district) district = loc.district;
          state = loc.state;
          locationStatus = 'detected';
          understood.push({
            key: 'location',
            label: 'Location',
            value: loc.canonical,
            status: 'detected',
          });
        } else if (matchedLocs.length > 1) {
          // Ambiguous multiple locations without a correction marker
          needsClarification = true;
          const names = matchedLocs.map((l) => l.canonical);
          clarificationPrompt = `Multiple locations mentioned (${names.join(', ')}). Which location should we search?`;
          clarificationOptions = names.map((n) => ({
            label: n,
            field: 'location',
            value: n,
          }));
        } else {
          // Check dynamic priest service areas & cities from DB
          const dynamicLocations = await getKnownServiceLocations();
          const dynHit = dynamicLocations.find((loc) =>
            new RegExp(`\\b${loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(effectiveText)
          );

          if (dynHit) {
            area = dynHit;
            locationStatus = 'detected';
            matchedPhrases.push(dynHit.toLowerCase());
            understood.push({
              key: 'location',
              label: 'Location',
              value: dynHit,
              status: 'detected',
            });
          } else {
            // Fuzzy ASCII fallback against known aliases
            const asciiWords = effectiveText.split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
            let fuzzyMatched = false;
            for (const loc of LOCATION_ALIASES) {
              const target = loc.canonical.toLowerCase();
              if (target.length < 5 || target.includes(' ')) continue;
              const maxDist = target.length >= 8 ? 2 : 1;
              const fuzzyWord = asciiWords.find((w) => editDistance(w, target) <= maxDist);
              if (fuzzyWord) {
                if (loc.type === 'area') area = loc.canonical;
                if (loc.city) city = loc.city;
                if (loc.district) district = loc.district;
                state = loc.state;
                locationStatus = 'inferred';
                matchedPhrases.push(fuzzyWord);
                understood.push({
                  key: 'location',
                  label: 'Location',
                  value: loc.canonical,
                  status: 'inferred',
                });
                fuzzyMatched = true;
                break;
              }
            }

            // Explicit locative phrase extraction (e.g., "Joramandir e 5000..." or "near Joramandir")
            if (!fuzzyMatched) {
              const nonPlaceTokens = new Set([
                'puja', 'pujo', 'pujor', 'taka', 'takar', 'moddhe', 'modhye', 'purohit',
                'priest', 'chai', 'dorkar', 'hindi', 'bengali', 'bangla', 'any', 'home',
              ]);
              const romanLocMatch = effectiveText.match(
                /^([a-z][a-z\s]{2,24}?)\s+(?:e|te|er\s+kache)\b/i
              );
              const enLocMatch = effectiveText.match(
                /\b(?:near|in|at|around)\s+([a-z][a-z\s]{2,24}?)(?=\s+(?:under|below|within|for|with|on|\d)|[.,!?]|$)/i
              );
              const candidate = (romanLocMatch?.[1] || enLocMatch?.[1] || '').trim();
              if (
                candidate &&
                !nonPlaceTokens.has(candidate.toLowerCase()) &&
                !/^\d+$/.test(candidate)
              ) {
                const formatted = candidate.replace(/\b\w/g, (c) => c.toUpperCase());
                area = formatted;
                locationStatus = 'inferred';
                matchedPhrases.push(candidate.toLowerCase());
                understood.push({
                  key: 'location',
                  label: 'Location',
                  value: formatted,
                  status: 'inferred',
                });
              }
            }
          }
        }
      }

      // 4. Maximum Budget Extraction
      const budgetMatch =
        effectiveText.match(
          /(?:under|below|within|max(?:imum)?|up\s*to|budget(?:\s*is)?|moddhe|niche|kom)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/
        ) ||
        effectiveText.match(/([\d,]+)\s*(?:takar|taka|টাকার|টাকা)(?:\s*(?:moddhe|niche|kom|মধ্যে|নিচে))?/) ||
        effectiveText.match(/₹\s*([\d,]+)/);

      if (budgetMatch) {
        const amount = Number(budgetMatch[1].replace(/,/g, ''));
        if (!Number.isNaN(amount) && amount > 0) {
          maxBudget = amount;
          budgetStatus = 'detected';
          understood.push({
            key: 'maxPrice',
            label: 'Max Budget',
            value: amount,
            status: 'detected',
          });
        }
      }

      // 5. Minimum Experience Extraction (explicit years = detected, qualitative = inferred)
      const expMatch = effectiveText.match(/\b(\d{1,2})\s*\+?\s*(?:years?|yrs?|bochor)\b/);
      if (expMatch) {
        const yrs = Number(expMatch[1]);
        if (!Number.isNaN(yrs) && yrs > 0 && yrs <= 80) {
          minExperience = yrs;
          expStatus = 'detected';
          understood.push({
            key: 'minExperience',
            label: 'Min Experience',
            value: yrs,
            status: 'detected',
          });
        }
      } else if (
        /\b(?:experienced|senior|veteran|obhigg)\b/.test(effectiveText) ||
        /অভিজ্ঞ/.test(effectiveText)
      ) {
        minExperience = 5;
        expStatus = 'inferred';
        understood.push({
          key: 'minExperience',
          label: 'Experienced (5+ yrs)',
          value: 5,
          status: 'inferred',
        });
      }

      // 6. Preferred Date & Availability Preference
      const isoDateMatch = effectiveText.match(/\b(\d{4}-\d{2}-\d{2})\b/);
      const textDateMatch = effectiveText.match(/\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/);
      if (isoDateMatch && !Number.isNaN(new Date(isoDateMatch[1]).getTime())) {
        preferredDate = isoDateMatch[1];
        dateStatus = 'detected';
        availabilityPreference = 'specific_date';
        availabilityStatus = 'inferred';
        understood.push({
          key: 'date',
          label: 'Date',
          value: preferredDate,
          status: 'detected',
        });
      } else if (textDateMatch && MONTHS[textDateMatch[2]]) {
        const iso = `${textDateMatch[3]}-${MONTHS[textDateMatch[2]]}-${textDateMatch[1].padStart(2, '0')}`;
        if (!Number.isNaN(new Date(iso).getTime())) {
          preferredDate = iso;
          dateStatus = 'detected';
          availabilityPreference = 'specific_date';
          availabilityStatus = 'inferred';
          understood.push({
            key: 'date',
            label: 'Date',
            value: iso,
            status: 'detected',
          });
        }
      }

      if (/\b(?:morning|sokal)\b/.test(effectiveText) || /সকাল/.test(effectiveText)) {
        availabilityPreference = 'morning';
        availabilityStatus = 'detected';
      } else if (/\b(?:afternoon|bikal)\b/.test(effectiveText) || /বিকাল|দুপুর/.test(effectiveText)) {
        availabilityPreference = 'afternoon';
        availabilityStatus = 'detected';
      } else if (/\b(?:evening|sondhya)\b/.test(effectiveText) || /সন্ধ্যা/.test(effectiveText)) {
        availabilityPreference = 'evening';
        availabilityStatus = 'detected';
      }

      // 7. Additional service requirements
      if (/\bwith\s+samagri\b/.test(effectiveText) || /সামগ্রী\s*সহ/.test(effectiveText)) {
        additionalRequirements.push('with samagri');
      }
    }

    // 8. Semantic residual query (canonical ceremony + remaining non-filler terms)
    const residual = stripStructuredPhrases(effectiveText, matchedPhrases);
    const semanticQuery =
      residual.length >= 2
        ? ceremonyName
          ? `${ceremonyName} ${residual}`.trim()
          : residual
        : ceremonyName || undefined;

    // 9. Compute overall confidence score (0..1)
    const statuses = [
      ceremonyStatus,
      languageStatus,
      locationStatus,
      budgetStatus,
      expStatus,
      dateStatus,
    ];
    const detectedCount = statuses.filter((s) => s === 'detected').length;
    const inferredCount = statuses.filter((s) => s === 'inferred').length;
    const confidence = needsClarification
      ? 0.4
      : Math.min(1, Number((0.5 + detectedCount * 0.1 + inferredCount * 0.05).toFixed(2)));

    return SearchIntentSchema.parse({
      originalQuery,
      normalizedQuery,
      detectedLanguages,
      isMixedLanguage,
      intent: {
        catalogId,
        ceremonyName,
        priestLanguage,
        area,
        city,
        district,
        state,
        pincode,
        maxBudget,
        minExperience,
        preferredDate,
        availabilityPreference,
        useSavedHomeAddress,
        additionalRequirements,
        semanticQuery,
      },
      fieldStatus: {
        ceremony: ceremonyStatus,
        priestLanguage: languageStatus,
        location: locationStatus,
        maxBudget: budgetStatus,
        minExperience: expStatus,
        preferredDate: dateStatus,
        availabilityPreference: availabilityStatus,
      },
      confidence,
      needsClarification,
      clarificationPrompt,
      clarificationOptions,
      understoodPreferences: understood,
    });
  }

  /**
   * Merges NL-understood SearchIntent with explicit API filter parameters.
   * Explicit UI/API parameters always override inferred/NL values.
   */
  async resolveFilterParams(params: PriestFilterParams = {}): Promise<{
    merged: PriestFilterParams;
    searchIntent: SearchIntent;
  }> {
    const rawQuery = (params.q || params.searchQuery || '').trim();
    const searchIntent = await this.understandQuery(rawQuery);
    const extracted = searchIntent.intent;

    const explicitLang =
      params.preferredLanguage?.trim() ||
      (params.language && params.language.toLowerCase() !== 'all' ? params.language.trim() : undefined);

    // If NL query extracted an explicit location, it MUST override any default pincode/locality
    const hasNlLocation = Boolean(extracted.pincode || extracted.area || extracted.city);

    const merged: PriestFilterParams = {
      ...params,
      q: rawQuery || undefined,
      // Only treat raw text as keyword searchQuery when no structured filters/ceremony were extracted
      searchQuery:
        params.searchQuery?.trim() ||
        (searchIntent.understoodPreferences.length === 0 && rawQuery ? rawQuery : undefined),
      semanticQuery: params.semanticQuery?.trim() || extracted.semanticQuery,
      catalogId: params.catalogId?.trim() || extracted.catalogId,
      serviceName: params.serviceName?.trim() || extracted.ceremonyName,
      language: explicitLang || extracted.priestLanguage,
      preferredLanguage: explicitLang || extracted.priestLanguage,
      pincode: hasNlLocation ? extracted.pincode : params.pincode?.trim() || extracted.pincode,
      locality: hasNlLocation ? extracted.area : params.locality?.trim() || extracted.area,
      serviceArea: hasNlLocation
        ? extracted.area || extracted.city
        : params.serviceArea?.trim() || extracted.area || extracted.city,
      city: hasNlLocation
        ? !extracted.area
          ? extracted.city
          : undefined
        : params.city?.trim() || (!extracted.area ? extracted.city : undefined),
      maxPrice: params.maxPrice !== undefined ? params.maxPrice : extracted.maxBudget,
      minExperience: params.minExperience !== undefined ? params.minExperience : extracted.minExperience,
      date: params.date?.trim() || extracted.preferredDate,
    };

    return { merged, searchIntent };
  }
}

export const queryUnderstandingService = new QueryUnderstandingService();

import { PriestFilterParams } from '../schemas/priest.schema.js';
import { ScoreBreakdownItem } from '../views/priest.view.js';

export interface RankablePriest {
  id: string;
  pincode?: string | null;
  city?: string;
  serviceAreas?: string[];
  languages?: string[];
  rating?: string | number | null;
  reviewCount?: number | null;
  experienceYears?: number | null;
  isAvailableOnDate?: boolean;
  semanticRelevance?: {
    similarity: number;
    matchedServices: string[];
  };
  services?: Array<{
    pujaCatalogId?: string | null;
    serviceName: string;
    price: number;
    isActive: boolean;
  }>;
}

export type RankedPriest<T extends RankablePriest> = T & {
  matchScore: number;
  scoreBreakdown: ScoreBreakdownItem[];
};

/**
 * Checks whether a priest meets all MANDATORY eligibility requirements:
 * - Requested ceremony (catalogId or serviceName)
 * - Budget (maxPrice / minPrice)
 * - Requested date availability (isAvailableOnDate === true when date is supplied)
 * - Minimum rating (if specified)
 * - Optional strict language / strict experience (only when explicitly marked mandatory)
 */
export function checkPriestEligibility(
  priest: RankablePriest,
  preferences: PriestFilterParams = {}
): boolean {
  const activeServices = (priest.services || []).filter((s) => s.isActive);

  // 1. Mandatory ceremony check (consistent with SQL: matches catalogId OR serviceName)
  let matchingServices = activeServices;
  if (preferences.catalogId) {
    const targetName = preferences.serviceName?.toLowerCase();
    matchingServices = matchingServices.filter(
      (s) =>
        s.pujaCatalogId === preferences.catalogId ||
        (targetName
          ? s.serviceName.toLowerCase().includes(targetName) ||
            targetName.includes(s.serviceName.toLowerCase())
          : false)
    );
    if (matchingServices.length === 0) return false;
  } else if (preferences.serviceName) {
    const target = preferences.serviceName.toLowerCase();
    matchingServices = matchingServices.filter(
      (s) =>
        s.serviceName.toLowerCase().includes(target) ||
        target.includes(s.serviceName.toLowerCase())
    );
    if (matchingServices.length === 0) return false;
  }

  // 2. Mandatory budget check
  if (preferences.maxPrice !== undefined && matchingServices.length > 0) {
    const hasAffordableService = matchingServices.some((s) => s.price <= preferences.maxPrice!);
    if (!hasAffordableService) return false;
  }
  if (preferences.minPrice !== undefined && matchingServices.length > 0) {
    const hasMinService = matchingServices.some((s) => s.price >= preferences.minPrice!);
    if (!hasMinService) return false;
  }

  // 3. Minimum rating check
  if (preferences.minRating !== undefined && Number(preferences.minRating) > 0) {
    const ratingVal = Number(priest.rating ?? 0);
    if (!Number.isFinite(ratingVal) || ratingVal < Number(preferences.minRating)) {
      return false;
    }
  }

  // 4. Mandatory date availability check (must be explicitly true when date is supplied)
  if (preferences.date && priest.isAvailableOnDate !== true) {
    return false;
  }

  // 5. Optional strict soft-preference overrides (only when user explicitly marks mandatory)
  if (preferences.strictLanguage) {
    const langQuery = (preferences.preferredLanguage || preferences.language || '').trim();
    if (langQuery && langQuery.toLowerCase() !== 'all') {
      const langs = Array.isArray(priest.languages) ? priest.languages : [];
      if (!langs.some((l) => l.toLowerCase() === langQuery.toLowerCase())) {
        return false;
      }
    }
  }

  if (preferences.strictExperience && preferences.minExperience !== undefined && Number(preferences.minExperience) > 0) {
    const exp = Number(priest.experienceYears ?? 0);
    if (!Number.isFinite(exp) || exp < Number(preferences.minExperience)) {
      return false;
    }
  }

  return true;
}

/**
 * Calculates a weighted match percentage (0 to 100) and per-factor breakdown for an eligible priest.
 * Canonical Weights: Location (30%), Rating (25%), Language (20%), Experience (15%), Reviews (10%).
 * Avoids double-counting; semantic similarity is surfaced in scoreBreakdown & used as a tie-breaker.
 */
export function calculatePriestScoreWithBreakdown(
  priest: RankablePriest,
  preferences: PriestFilterParams = {}
): { matchScore: number; scoreBreakdown: ScoreBreakdownItem[] } {
  // 1. Location score (30%)
  let locationScore = 0;
  let locationStatus: ScoreBreakdownItem['status'] = 'not_specified';
  let locationReason = 'No location preference specified';
  const areaQuery = (preferences.serviceArea || preferences.locality || preferences.city || '').trim();
  const hasLocationPref = Boolean(preferences.pincode || areaQuery);

  if (preferences.pincode && priest.pincode === preferences.pincode) {
    locationScore = 100;
    locationStatus = 'matched';
    locationReason = `Exact pincode match (${priest.pincode})`;
  } else if (
    areaQuery &&
    ((priest.city || '').toLowerCase().includes(areaQuery.toLowerCase()) ||
      (Array.isArray(priest.serviceAreas) ? priest.serviceAreas : []).some((area) =>
        area.toLowerCase().includes(areaQuery.toLowerCase())
      ))
  ) {
    locationScore = 60;
    locationStatus = 'partial';
    locationReason = `Serves ${areaQuery}`;
  } else if (hasLocationPref) {
    locationStatus = 'unmatched';
    locationReason = 'Outside requested area';
  }

  // 2. Rating score (25%)
  const rawRating = Number(priest.rating ?? 0);
  const safeRating = Number.isFinite(rawRating) ? Math.min(Math.max(rawRating, 0), 5) : 0;
  const ratingScore = Math.round((safeRating / 5) * 100);
  const ratingStatus: ScoreBreakdownItem['status'] =
    safeRating === 0 ? 'unmatched' : safeRating >= 4 ? 'matched' : 'partial';
  const ratingReason =
    safeRating > 0 ? `${safeRating.toFixed(1)}★ average rating` : 'No ratings yet';

  // 3. Language score (20%)
  let languageScore = 0;
  let languageStatus: ScoreBreakdownItem['status'] = 'not_specified';
  const langQuery = (preferences.preferredLanguage || preferences.language || '').trim();
  const languages = Array.isArray(priest.languages) ? priest.languages : [];
  const matchedLang = langQuery
    ? languages.find((l) => l.toLowerCase() === langQuery.toLowerCase())
    : undefined;
  let languageReason = 'No language preference specified';

  if (matchedLang) {
    languageScore = 100;
    languageStatus = 'matched';
    languageReason = `Speaks ${matchedLang}`;
  } else if (langQuery) {
    languageStatus = 'unmatched';
    languageReason = `Does not list ${langQuery}`;
  }

  // 4. Experience score (15%, saturates at 20 years; boosts if minExperience preference is met)
  const rawExp = Number(priest.experienceYears ?? 0);
  const safeExp = Number.isFinite(rawExp) ? Math.max(rawExp, 0) : 0;
  const experienceScore = Math.round(Math.min(safeExp / 20, 1) * 100);
  const requestedMinExp = Number(preferences.minExperience ?? 0);
  const experienceStatus: ScoreBreakdownItem['status'] =
    safeExp === 0
      ? 'unmatched'
      : requestedMinExp > 0
        ? safeExp >= requestedMinExp
          ? 'matched'
          : 'partial'
        : safeExp >= 3
          ? 'matched'
          : 'partial';
  const experienceReason =
    safeExp > 0 ? `${safeExp} years of experience` : 'Experience not listed';

  // 5. Reviews score (10%, log-scaled saturation at 50 reviews)
  const rawReviews = Number(priest.reviewCount ?? 0);
  const safeReviews = Number.isFinite(rawReviews) ? Math.max(rawReviews, 0) : 0;
  const reviewScore = Math.round(
    Math.min(Math.log10(safeReviews + 1) / Math.log10(51), 1) * 100
  );
  const reviewStatus: ScoreBreakdownItem['status'] =
    safeReviews === 0 ? 'unmatched' : safeReviews >= 10 ? 'matched' : 'partial';
  const reviewReason =
    safeReviews > 0
      ? `${safeReviews} ${safeReviews === 1 ? 'review' : 'reviews'}`
      : 'No reviews yet';

  const exactRating = (safeRating / 5) * 100;
  const exactExp = Math.min(safeExp / 20, 1) * 100;
  const exactReviews = Math.min(Math.log10(safeReviews + 1) / Math.log10(51), 1) * 100;

  const weighted =
    locationScore * 0.30 +
    exactRating * 0.25 +
    languageScore * 0.20 +
    exactExp * 0.15 +
    exactReviews * 0.10;

  const breakdown: ScoreBreakdownItem[] = [
    { key: 'location', label: 'Location', score: locationScore, status: locationStatus, reason: locationReason },
    { key: 'rating', label: 'Rating', score: ratingScore, status: ratingStatus, reason: ratingReason },
    { key: 'language', label: 'Language', score: languageScore, status: languageStatus, reason: languageReason },
    { key: 'experience', label: 'Experience', score: experienceScore, status: experienceStatus, reason: experienceReason },
    { key: 'reviews', label: 'Reviews', score: reviewScore, status: reviewStatus, reason: reviewReason },
  ];

  if (preferences.semanticQuery?.trim()) {
    const sim = priest.semanticRelevance?.similarity ?? 0;
    const semanticScore = Math.round(Math.min(Math.max(sim, 0), 1) * 100);
    const semanticStatus: ScoreBreakdownItem['status'] =
      semanticScore >= 70 ? 'matched' : semanticScore >= 45 ? 'partial' : 'unmatched';
    const matchedNames = priest.semanticRelevance?.matchedServices?.slice(0, 2).join(', ');
    breakdown.unshift({
      key: 'semantic',
      label: 'Ritual Match',
      score: semanticScore,
      status: semanticStatus,
      reason: matchedNames ? `Semantic match: ${matchedNames}` : 'No close semantic ritual match',
    });
  }

  return {
    matchScore: Math.round(weighted),
    scoreBreakdown: breakdown,
  };
}

/**
 * Convenience wrapper returning only the 0-100 matchScore.
 */
export function calculatePriestScore(
  priest: RankablePriest,
  preferences: PriestFilterParams = {}
): number {
  return calculatePriestScoreWithBreakdown(priest, preferences).matchScore;
}

/**
 * Filters eligible priests, scores them (0-100%), and sorts descending with deterministic tie-breakers.
 */
export function rankPriests<T extends RankablePriest>(
  priests: T[],
  preferences: PriestFilterParams = {}
): RankedPriest<T>[] {
  return priests
    .filter((priest) => checkPriestEligibility(priest, preferences))
    .map((priest) => {
      const { matchScore, scoreBreakdown } = calculatePriestScoreWithBreakdown(priest, preferences);
      return {
        ...priest,
        matchScore,
        scoreBreakdown,
      };
    })
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      const semDiff = (b.semanticRelevance?.similarity ?? 0) - (a.semanticRelevance?.similarity ?? 0);
      if (Math.abs(semDiff) > 0.001) return semDiff;
      const ratingDiff = (Number(b.rating ?? 0) || 0) - (Number(a.rating ?? 0) || 0);
      if (ratingDiff !== 0) return ratingDiff;
      const reviewDiff = (Number(b.reviewCount ?? 0) || 0) - (Number(a.reviewCount ?? 0) || 0);
      if (reviewDiff !== 0) return reviewDiff;
      return a.id.localeCompare(b.id);
    });
}

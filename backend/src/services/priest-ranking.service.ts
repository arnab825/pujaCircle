import { PriestFilterParams } from '../schemas/priest.schema.js';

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
  services?: Array<{
    pujaCatalogId?: string | null;
    serviceName: string;
    price: number;
    isActive: boolean;
  }>;
}

export type RankedPriest<T extends RankablePriest> = T & { matchScore: number };

/**
 * Checks whether a priest meets all mandatory requirements (ceremony, budget, date availability).
 */
export function checkPriestEligibility(
  priest: RankablePriest,
  preferences: PriestFilterParams = {}
): boolean {
  const activeServices = (priest.services || []).filter((s) => s.isActive);

  // 1. Mandatory ceremony check
  let matchingServices = activeServices;
  if (preferences.catalogId) {
    matchingServices = matchingServices.filter((s) => s.pujaCatalogId === preferences.catalogId);
    if (matchingServices.length === 0) return false;
  } else if (preferences.serviceName) {
    const target = preferences.serviceName.toLowerCase();
    matchingServices = matchingServices.filter((s) => s.serviceName.toLowerCase().includes(target));
    if (matchingServices.length === 0) return false;
  }

  // 2. Mandatory budget check
  if (preferences.maxPrice !== undefined && matchingServices.length > 0) {
    const hasAffordableService = matchingServices.some((s) => s.price <= preferences.maxPrice!);
    if (!hasAffordableService) return false;
  }

  // 3. Mandatory date availability check (must be explicitly true when date is supplied)
  if (preferences.date && priest.isAvailableOnDate !== true) {
    return false;
  }

  return true;
}

/**
 * Calculates a weighted match percentage (0 to 100) for an eligible priest.
 * Weights: Location (30%), Rating (25%), Language (20%), Experience (15%), Reviews (10%).
 */
export function calculatePriestScore(
  priest: RankablePriest,
  preferences: PriestFilterParams = {}
): number {
  // 1. Location score (0..100, weight 30%)
  let locationScore = 0;
  const areaQuery = (preferences.serviceArea || preferences.locality || preferences.city || '').toLowerCase();
  if (preferences.pincode && priest.pincode === preferences.pincode) {
    locationScore = 100;
  } else if (
    areaQuery &&
    ((priest.city || '').toLowerCase().includes(areaQuery) ||
      (Array.isArray(priest.serviceAreas) ? priest.serviceAreas : []).some((area) =>
        area.toLowerCase().includes(areaQuery)
      ))
  ) {
    locationScore = 60;
  }

  // 2. Rating score (0..100, weight 25%)
  const rawRating = Number(priest.rating ?? 0);
  const safeRating = Number.isFinite(rawRating) ? Math.min(Math.max(rawRating, 0), 5) : 0;
  const ratingScore = (safeRating / 5) * 100;

  // 3. Language score (0..100, weight 20%)
  let languageScore = 0;
  const langQuery = (preferences.preferredLanguage || preferences.language || '').toLowerCase();
  const languages = Array.isArray(priest.languages) ? priest.languages : [];
  if (langQuery && languages.some((l) => l.toLowerCase() === langQuery)) {
    languageScore = 100;
  }

  // 4. Experience score (0..100, weight 15%, saturates at 20 years)
  const rawExp = Number(priest.experienceYears ?? 0);
  const safeExp = Number.isFinite(rawExp) ? Math.max(rawExp, 0) : 0;
  const experienceScore = Math.min(safeExp / 20, 1) * 100;

  // 5. Reviews score (0..100, weight 10%, log-scaled saturation at 50 reviews)
  const rawReviews = Number(priest.reviewCount ?? 0);
  const safeReviews = Number.isFinite(rawReviews) ? Math.max(rawReviews, 0) : 0;
  const reviewScore = Math.min(Math.log10(safeReviews + 1) / Math.log10(51), 1) * 100;

  const weighted =
    locationScore * 0.30 +
    ratingScore * 0.25 +
    languageScore * 0.20 +
    experienceScore * 0.15 +
    reviewScore * 0.10;

  return Math.round(weighted);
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
    .map((priest) => ({
      ...priest,
      matchScore: calculatePriestScore(priest, preferences),
    }))
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      const ratingDiff = (Number(b.rating ?? 0) || 0) - (Number(a.rating ?? 0) || 0);
      if (ratingDiff !== 0) return ratingDiff;
      const reviewDiff = (Number(b.reviewCount ?? 0) || 0) - (Number(a.reviewCount ?? 0) || 0);
      if (reviewDiff !== 0) return reviewDiff;
      return a.id.localeCompare(b.id);
    });
}

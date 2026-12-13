import { PriestFilterParams } from '../schemas/priest.schema.js';

export interface RankablePriest {
  id: string;
  pincode?: string | null;
  city?: string;
  serviceAreas?: string[];
  languages?: string[];
  rating?: string | number;
  reviewCount?: number;
  experienceYears?: number;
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
 * Checks whether a priest meets all mandatory requirements (budget, ceremony, availability).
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

  // 3. Mandatory availability check
  if (preferences.date && priest.isAvailableOnDate === false) {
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
  // 1. Location score (0.30)
  let locationScore = 0;
  const areaQuery = (preferences.serviceArea || preferences.locality || preferences.city || '').toLowerCase();
  if (preferences.pincode && priest.pincode === preferences.pincode) {
    locationScore = 1.0;
  } else if (
    areaQuery &&
    ((priest.city || '').toLowerCase().includes(areaQuery) ||
      (priest.serviceAreas || []).some((area) => area.toLowerCase().includes(areaQuery)))
  ) {
    locationScore = 0.6;
  }

  // 2. Rating score (0.25)
  const ratingScore = Math.min(Number(priest.rating || 0) / 5, 1.0);

  // 3. Language score (0.20)
  let languageScore = 0;
  const langQuery = (preferences.preferredLanguage || preferences.language || '').toLowerCase();
  if (langQuery && (priest.languages || []).some((l) => l.toLowerCase() === langQuery)) {
    languageScore = 1.0;
  }

  // 4. Experience score (0.15)
  const experienceScore = Math.min((priest.experienceYears || 0) / 20, 1.0);

  // 5. Reviews score (0.10)
  const reviewScore = Math.min((priest.reviewCount || 0) / 50, 1.0);

  const weightedSum =
    locationScore * 0.30 +
    ratingScore * 0.25 +
    languageScore * 0.20 +
    experienceScore * 0.15 +
    reviewScore * 0.10;

  return Math.round(weightedSum * 100);
}

/**
 * Filters eligible priests, scores them (0-100%), and sorts descending by matchScore.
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
    .sort((a, b) => b.matchScore - a.matchScore);
}

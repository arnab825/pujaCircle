import { AccountStatus } from '@/types/auth.types';

export type PriestApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type MatchStatus = 'matched' | 'partial' | 'unmatched' | 'not_specified';

export interface PriestMatchFactor {
  key: 'location' | 'rating' | 'language' | 'experience' | 'reviews' | 'semantic';
  label: string;
  score: number;
  status: MatchStatus;
  reason: string;
}

export interface PriestService {
  id: string;
  priestId: string;
  serviceName: string;
  pujaCatalogId?: string;
  isCustom?: boolean;
  category?: string;
  samagriList?: string[];
  price: number; // Single authoritative service price in INR (₹)
  durationMinutes?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Priest {
  id: string;
  userId?: string;
  fullName: string;
  displayName: string;
  phoneNumber: string;
  email?: string;
  isPhoneVerified: boolean;
  isEmailVerified?: boolean;
  approvalStatus: PriestApprovalStatus;
  accountStatus: AccountStatus;
  banReason?: string;
  rejectionReason?: string;
  experienceYears: number;
  matchScore?: number;
  scoreBreakdown?: PriestMatchFactor[];
  semanticRelevance?: {
    similarity: number;
    matchedServices: string[];
  };
  bio: string;
  languages: string[];
  serviceAreas: string[];
  city: string;
  state: string;
  pincode?: string;
  profileImageUrl: string;
  avatarUrl?: string;
  rating?: number;
  reviewCount?: number;
  completedPujas?: number;
  defaultStartTime?: string;
  defaultEndTime?: string;
  services?: PriestService[];
  createdAt: string;
  updatedAt?: string;
}

export interface Ritual {
  id: string;
  name: string;
  slug: string;
  description: string;
  approximateDurationMinutes: number;
  category: string;
  requirements: string[];
  imageUrl?: string;
  suggestedDakshina?: number;
}

export interface LocalitySuggestion {
  name: string;
  city: string;
  state: string;
  district?: string;
  pincode: string;
}



/**
 * Legacy interfaces kept for backward-compatibility
 */
export interface WeeklyAvailabilityRule {
  id: string;
  priestId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  bufferMinutes: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type PriestExceptionType = 'BLOCK' | 'CUSTOM_HOURS';

export interface PriestAvailabilityException {
  id: string;
  priestId: string;
  exceptionType: PriestExceptionType;
  startAt: string;
  endAt: string;
  reason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilityException {
  id: string;
  priestId: string;
  date: string;
  type: 'BLOCKED' | 'CUSTOM';
  reason?: string;
  customSlots?: Array<{
    startTime: string;
    endTime: string;
  }>;
  createdAt: string;
}

export interface PriestRegistrationRequest {
  fullName: string;
  phoneNumber: string;
  email?: string;
  experienceYears: number;
  matchScore?: number;
  scoreBreakdown?: PriestMatchFactor[];
  semanticRelevance?: {
    similarity: number;
    matchedServices: string[];
  };
  bio: string;
  languages: string[];
  serviceAreas: string[];
  city: string;
  state: string;
}

export interface PriestFilterParams {
  q?: string;
  pincode?: string;
  locality?: string;
  serviceArea?: string;
  city?: string;
  selectedAddressId?: string;
  catalogId?: string;
  serviceName?: string;
  ritualSlug?: string;
  language?: string;
  preferredLanguage?: string;
  searchQuery?: string;
  semanticQuery?: string;
  date?: string;
  status?: PriestApprovalStatus | 'ALL';
  accountStatus?: AccountStatus | 'ALL';
  minPrice?: number;
  maxPrice?: number;
  minExperience?: number;
  minRating?: number;
}

export interface ClarificationOption {
  label: string;
  field: string;
  value: string;
}

export interface UnderstoodPreferenceItem {
  key: 'language' | 'ceremony' | 'pincode' | 'location' | 'maxPrice' | 'minExperience' | 'date' | 'availability' | 'homeAddress';
  label: string;
  value: string | number | boolean;
  status?: 'detected' | 'inferred' | 'missing';
}

export interface PriestSearchMeta {
  total: number;
  resultCount: number;
  locationSource?: 'explicit_search' | 'saved_selected' | 'saved_default' | 'not_available';
  isLocationOverride?: boolean;
  activeLocation?: {
    area?: string | null;
    city?: string | null;
    district?: string | null;
    state?: string | null;
    pincode?: string | null;
    validated?: boolean;
  };
  understoodPreferences?: UnderstoodPreferenceItem[];
  needsClarification?: boolean;
  clarificationPrompt?: string;
  clarificationOptions?: ClarificationOption[];
  emptyResultInfo?: {
    reason: string;
    message: string;
    didFallbackToSavedAddress: boolean;
  };
}

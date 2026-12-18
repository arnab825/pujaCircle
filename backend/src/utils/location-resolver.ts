import { eq, and, desc } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { addresses } from '@/models/address.model.js';
import { geoService } from '@/services/geo.service.js';
import { LOCATION_ALIASES } from '@/services/search-normalization.service.js';

export type LocationSource =
  | 'explicit_search'
  | 'saved_selected'
  | 'saved_default'
  | 'not_available';

export interface ResolvedLocation {
  area?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  source: LocationSource;
  validated: boolean;
  isOverride: boolean;
}

export interface LocationResolverInput {
  explicitPincode?: string;
  explicitArea?: string;
  explicitCity?: string;
  selectedAddressId?: string;
  userId?: string;
}

/**
 * Validates an explicit location against India Post / GeoService (for 6-digit PINs)
 * or canonical LOCATION_ALIASES (for area/city names).
 */
async function validateExplicitLocation(
  cleanPin: string,
  cleanArea: string,
  cleanCity: string
): Promise<{
  validated: boolean;
  district?: string | null;
  state?: string | null;
  city?: string | null;
}> {
  if (cleanPin.length === 6) {
    try {
      const geoRes = await geoService.lookupPincode(cleanPin);
      if (geoRes?.locations && geoRes.locations.length > 0) {
        const first = geoRes.locations[0];
        return {
          validated: true,
          district: first.district || null,
          state: first.state || null,
          city: cleanCity || first.city || null,
        };
      }
    } catch {
      // Network timeout shouldn't block valid 6-digit PIN format
    }
    return { validated: true, city: cleanCity || null };
  }

  const term = (cleanArea || cleanCity).toLowerCase();
  const aliasMatch = LOCATION_ALIASES.find(
    (loc) =>
      loc.canonical.toLowerCase() === term ||
      loc.patterns.some((p) => p === term)
  );
  if (aliasMatch) {
    return {
      validated: true,
      city: cleanCity || aliasMatch.city || null,
      district: aliasMatch.district || null,
      state: aliasMatch.state,
    };
  }

  return { validated: false, city: cleanCity || null };
}

/**
 * Resolves the active search location without ever modifying saved profile addresses:
 * 1. Explicit search location (pincode / area / city) — never falls back to saved address
 * 2. User-selected saved address
 * 3. User's default saved address
 * 4. not_available
 */
export async function resolveSearchLocation(
  input: LocationResolverInput
): Promise<ResolvedLocation> {
  const cleanPin = (input.explicitPincode || '').trim().replace(/\D/g, '');
  const cleanArea = (input.explicitArea || '').trim();
  const cleanCity = (input.explicitCity || '').trim();

  // 1. Explicit search location takes strict priority over saved addresses
  if (cleanPin.length === 6 || cleanArea || cleanCity) {
    const geoValidation = await validateExplicitLocation(cleanPin, cleanArea, cleanCity);

    let hasSavedAddress = false;
    if (input.userId) {
      try {
        const [saved] = await db
          .select({ id: addresses.id })
          .from(addresses)
          .where(eq(addresses.userId, input.userId))
          .limit(1);
        hasSavedAddress = Boolean(saved);
      } catch {
        hasSavedAddress = false;
      }
    }

    return {
      area: cleanArea || null,
      city: geoValidation.city || cleanCity || null,
      district: geoValidation.district || null,
      state: geoValidation.state || null,
      pincode: cleanPin.length === 6 ? cleanPin : null,
      source: 'explicit_search',
      validated: geoValidation.validated,
      isOverride: hasSavedAddress,
    };
  }

  // 2 & 3. Saved address lookup for authenticated user (selected -> default)
  if (input.userId) {
    if (input.selectedAddressId) {
      const [selected] = await db
        .select()
        .from(addresses)
        .where(and(eq(addresses.id, input.selectedAddressId), eq(addresses.userId, input.userId)))
        .limit(1);
      if (selected) {
        return {
          area: selected.locality || selected.villageTown || null,
          city: selected.city,
          district: selected.district,
          state: selected.state,
          pincode: selected.pincode,
          source: 'saved_selected',
          validated: true,
          isOverride: false,
        };
      }
    }

    const [defaultAddr] = await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, input.userId))
      .orderBy(desc(addresses.isDefault))
      .limit(1);

    if (defaultAddr) {
      return {
        area: defaultAddr.locality || defaultAddr.villageTown || null,
        city: defaultAddr.city,
        district: defaultAddr.district,
        state: defaultAddr.state,
        pincode: defaultAddr.pincode,
        source: 'saved_default',
        validated: true,
        isOverride: false,
      };
    }
  }

  // 4. No location available
  return { source: 'not_available', validated: false, isOverride: false };
}

import { eq, and, desc } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { addresses } from '@/models/address.model.js';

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
}

export interface LocationResolverInput {
  explicitPincode?: string;
  explicitArea?: string;
  explicitCity?: string;
  selectedAddressId?: string;
  userId?: string;
}

/**
 * Resolves the active search location without ever modifying saved profile addresses:
 * 1. Explicit search location (pincode / area / city)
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

  // 1. Explicit search location takes priority over saved addresses
  if (cleanPin.length === 6 || cleanArea || cleanCity) {
    return {
      area: cleanArea || null,
      city: cleanCity || null,
      pincode: cleanPin.length === 6 ? cleanPin : null,
      source: 'explicit_search',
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
      };
    }
  }

  // 4. No location available
  return { source: 'not_available' };
}

import { eq, desc, and } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { addresses, Address } from '@/models/address.model.js';
import { CreateAddressInput, UpdateAddressInput } from '@/schemas/address.schema.js';
import { AppError } from '@/utils/AppError.js';

// Service managing devotee ceremonial venue addresses
export class AddressService {
  // Retrieve all saved addresses for a devotee
  async getAddresses(userId: string): Promise<Address[]> {
    return await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, userId))
      .orderBy(desc(addresses.isDefault));
  }

  // Add a new ceremonial address for a devotee (enforces max 2 addresses unless replaceAddressId is provided & confirmed)
  async createAddress(userId: string, data: CreateAddressInput): Promise<Address> {
    const { replaceAddressId, confirmReplacement, landmark: _landmark, ...addressFields } = data;

    if (replaceAddressId && confirmReplacement === false) {
      throw new AppError(400, 'Explicit confirmation is required to replace a saved address.');
    }

    try {
      return await db.transaction(async (tx) => {
        const existing = await tx
          .select({ id: addresses.id, isDefault: addresses.isDefault })
          .from(addresses)
          .where(eq(addresses.userId, userId));

        let inheritedDefault = Boolean(addressFields.isDefault);

        if (replaceAddressId) {
          const target = existing.find((a) => a.id === replaceAddressId);
          if (!target) {
            throw new AppError(404, 'Address selected for replacement was not found.');
          }
          if (target.isDefault) {
            inheritedDefault = true;
          }
          await tx
            .delete(addresses)
            .where(and(eq(addresses.id, replaceAddressId), eq(addresses.userId, userId)));
        } else if (existing.length >= 2) {
          throw new AppError(
            400,
            'You can save up to 2 addresses. Please select an existing address to replace.'
          );
        }

        if (inheritedDefault) {
          await tx
            .update(addresses)
            .set({ isDefault: false, updatedAt: new Date() })
            .where(eq(addresses.userId, userId));
        }

        const [newAddress] = await tx
          .insert(addresses)
          .values({
            userId,
            ...addressFields,
            isDefault: inheritedDefault || existing.length === 0,
            locality: addressFields.locality || addressFields.villageTown || addressFields.city,
          })
          .returning();

        return newAddress;
      });
    } catch (err: any) {
      if (err instanceof AppError) throw err;
      // Handle concurrent insert hitting check_max_two_addresses DB trigger
      if (err?.code === 'P0001' || String(err?.message || '').includes('at most 2 saved addresses')) {
        throw new AppError(
          409,
          'You can save up to 2 addresses. Please select an existing address to replace.'
        );
      }
      throw new AppError(500, 'Failed to register address. Please try again.');
    }
  }

  // Update an existing address
  async updateAddress(
    addressId: string,
    userId: string,
    data: UpdateAddressInput
  ): Promise<Address> {
    if (data.isDefault) {
      await db
        .update(addresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(addresses.userId, userId));
    }

    const updatePayload: Record<string, any> = {
      ...data,
      updatedAt: new Date(),
    };
    if (data.villageTown && !data.locality) {
      updatePayload.locality = data.villageTown;
    } else if (data.city && !data.locality && !data.villageTown) {
      updatePayload.locality = data.city;
    }

    const [updated] = await db
      .update(addresses)
      .set(updatePayload)
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
      .returning();

    if (!updated) {
      throw new AppError(404, 'Address not found or unauthorized.');
    }

    return updated;
  }

  // Delete an address by ID
  async deleteAddress(addressId: string, userId: string): Promise<void> {
    const [deleted] = await db
      .delete(addresses)
      .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
      .returning();

    if (!deleted) {
      throw new AppError(404, 'Address not found or unauthorized.');
    }
  }

  // Set an address as the default ceremonial venue
  async setDefaultAddress(addressId: string, userId: string): Promise<Address> {
    return await db.transaction(async (tx) => {
      // 1. Reset isDefault for all other addresses of this user
      await tx
        .update(addresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(addresses.userId, userId));

      // 2. Set isDefault = true for the target addressId
      const [updated] = await tx
        .update(addresses)
        .set({ isDefault: true, updatedAt: new Date() })
        .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
        .returning();

      if (!updated) {
        throw new AppError(404, 'Address not found or unauthorized.');
      }

      return updated;
    });
  }
}

export const addressService = new AddressService();

import { z } from 'zod';
import { reasonSchema } from './common.schema.js';

/**
 * [SCHEMA] Booking Validation Schemas
 * Strict validation bounds for ceremony bookings, devotee ratings, and cancellations.
 */
export const createBookingSchema = z.object({
  priestId: z.string().uuid('Invalid Priest ID format'),
  priestServiceId: z.string().uuid('Invalid Priest Service ID format').optional(),
  pujaCatalogId: z.string().uuid('Invalid Puja Catalog ID format').optional(),
  addressId: z.string().uuid('Invalid Address ID format'),
  // bookingDate is required — a puja booking must have a scheduled date
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'bookingDate must be in YYYY-MM-DD format'),
  scheduledDate: z.string().optional(), // derived server-side, optional from client
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  totalPrice: z.coerce.number().int().positive('Price must be greater than zero').optional(),
  servicePrice: z.coerce.number().int().positive('Price must be greater than zero').optional(),
  serviceName: z.string().optional(),
  specialInstructions: z.string().trim().max(1000).optional(),
  landmark: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(1000).optional(),
  userNotes: z.string().trim().max(1000).optional(),
});

export const ratingSchema = z.object({
  bookingId: z.string().uuid('Invalid Booking ID format').optional(),
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5 stars').max(5, 'Rating must be between 1 and 5 stars'),
  review: z.string().trim().max(2000, 'Review cannot exceed 2000 characters').optional().nullable(),
  userId: z.string().optional(),
});

export const bookingActionReasonSchema = z
  .object({
    reason: reasonSchema,
    priestId: z.string().optional(),
    userId: z.string().optional(),
    completionCode: z.string().optional(),
  })
  .optional()
  .default({});

export const bookingQuerySchema = z.object({
  userId: z.string().uuid('Invalid user ID format').optional(),
  priestId: z.string().uuid('Invalid priest ID format').optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const validateBookingLocationSchema = z.object({
  priestId: z.string().uuid('Invalid Priest ID format'),
  addressId: z.string().uuid('Invalid Address ID format').optional(),
  pincode: z.string().trim().regex(/^\d{6}$/, 'PIN code must be a 6-digit number').optional(),
  locality: z.string().trim().max(255).optional(),
  city: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
});

export type ValidateBookingLocationInput = z.infer<typeof validateBookingLocationSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type RatingInput = z.infer<typeof ratingSchema>;
export type BookingActionReasonInput = z.infer<typeof bookingActionReasonSchema>;
export type BookingQueryInput = z.infer<typeof bookingQuerySchema>;

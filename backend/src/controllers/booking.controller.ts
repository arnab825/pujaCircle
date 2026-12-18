import { Request, Response, NextFunction } from 'express';
import { sendSuccess, sendError } from '@/views/response.view.js';
import { bookingService } from '@/services/booking.service.js';
import { getPagination } from '@/utils/pagination.js';
import { resolvePriestProfileId } from '@/services/priest.service.js';

// Controller managing ceremony reservations, lifecycle status transitions, and devotee reviews
export class BookingController {
  // GET /api/v1/bookings
  async getBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { role, id: authUserId } = req.user!;
      let filterUserId: string | undefined;
      let filterPriestId: string | undefined;

      if (role === 'USER') {
        // Devotees can only access their own bookings
        filterUserId = authUserId;
      } else if (role === 'PRIEST') {
        // Priests can only access appointments booked with them
        filterPriestId = authUserId;
      } else if (role === 'ADMIN') {
        // Admins can query any user or priest bookings
        filterUserId = typeof req.query.userId === 'string' ? req.query.userId : undefined;
        filterPriestId = typeof req.query.priestId === 'string' ? req.query.priestId : undefined;
      }

      const { page, limit } = getPagination(req.query);
      const bookings = await bookingService.getBookings({
        userId: filterUserId,
        priestId: filterPriestId,
        page,
        limit,
      });
      sendSuccess(res, 'Bookings retrieved.', bookings);
    } catch (error) {
      next(error);
    }
  }

  // GET /api/v1/bookings/:id
  async getBookingById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.getBookingById(req.params.id);
      
      // Enforce role-based access to booking details
      if (req.user?.role === 'USER' && booking.userId !== req.user.id) {
        sendError(res, 'Access denied. You can only view your own bookings.', 403);
        return;
      }
      if (req.user?.role === 'PRIEST') {
        const myPriestId = await resolvePriestProfileId(req.user.id);
        if (booking.priestId !== myPriestId && booking.priestId !== req.user.id) {
          sendError(res, 'Access denied. You can only view your own appointments.', 403);
          return;
        }
      }

      sendSuccess(res, `Booking ${req.params.id} retrieved.`, booking);
    } catch (error) {
      next(error);
    }
  }

  // POST /api/v1/bookings/validate-location
  async validateLocation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await bookingService.validateBookingLocation(req.user!.id, req.body);
      sendSuccess(res, result.message, result);
    } catch (error) {
      next(error);
    }
  }

  // POST /api/v1/bookings
  async createBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.createBooking(req.user!.id, req.body);
      sendSuccess(res, 'Booking request submitted successfully.', booking, 201);
    } catch (error) {
      next(error);
    }
  }

  // POST /api/v1/bookings/:id/accept
  async acceptBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await bookingService.acceptBooking(req.params.id, req.user!.id);
      sendSuccess(res, `Booking ${req.params.id} accepted successfully.`, result);
    } catch (error) {
      next(error);
    }
  }

  // POST /api/v1/bookings/:id/reject
  async rejectBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await bookingService.rejectBooking(
        req.params.id,
        req.user!.id,
        req.body?.reason
      );
      sendSuccess(res, `Booking ${req.params.id} declined.`, result);
    } catch (error) {
      next(error);
    }
  }

  // POST /api/v1/bookings/:id/cancel
  async cancelBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await bookingService.cancelBooking(
        req.params.id,
        req.user!.id,
        req.body?.reason
      );
      sendSuccess(res, `Booking ${req.params.id} cancelled successfully.`, result);
    } catch (error) {
      next(error);
    }
  }

  // POST /api/v1/bookings/:id/complete
  async completeBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await bookingService.completeBooking(
        req.params.id,
        req.user!.id,
        req.body?.completionCode
      );
      sendSuccess(res, `Ceremony ${req.params.id} marked as completed.`, result);
    } catch (error) {
      next(error);
    }
  }

  // POST /api/v1/bookings/:id/rating
  async submitRating(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookingId = req.params?.id || req.body?.bookingId;
      const result = await bookingService.submitRating(req.user!.id, { ...req.body, bookingId });
      sendSuccess(res, 'Devotee rating submitted with blessings.', result, 201);
    } catch (error) {
      next(error);
    }
  }
}

export const bookingController = new BookingController();

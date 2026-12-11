import { NextFunction, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { BookingService } from '../services/BookingService';
import { parsePositiveIntId } from '../utils/requestParams';

/**
 * HTTP controller handling ticket booking, seat additions, user booking
 * history, and booking cancellations.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  bookTickets = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const userId = this.requireUserId(req);
      const eventId = parsePositiveIntId(req.params.id, 'event');
      const result = this.bookingService.bookTickets(userId, eventId, req.body?.tickets);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const eventId = parsePositiveIntId(req.params.id, 'event');
      const event = this.bookingService.addSeats(eventId, req.body?.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  getMyBookings = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const userId = this.requireUserId(req);
      const bookings = this.bookingService.getMyBookings(userId);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancelBooking = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const userId = this.requireUserId(req);
      const bookingId = parsePositiveIntId(req.params.id, 'booking');
      const result = this.bookingService.cancelBooking(userId, bookingId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  private requireUserId(req: AuthenticatedRequest): number {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    return req.user.userId;
  }
}

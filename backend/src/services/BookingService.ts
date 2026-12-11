import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors/AppError';
import {
  BookingWithEvent,
  BookTicketsResult,
  CancelBookingResult,
  EventRecord,
  IBookingRepository,
  IEventRepository,
} from '../types/models';

/**
 * Coordinates ticket booking, seat replenishment, and booking cancellation
 * while enforcing all domain invariants.
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  bookTickets(userId: number, eventId: number, rawTickets: unknown): BookTicketsResult {
    const tickets = this.requirePositiveInteger(rawTickets, 'Ticket count');

    const event = this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError(`Event with ID ${eventId} was not found`);
    }

    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
    }

    if (tickets > event.seatsAvailable) {
      throw new ConflictError(
        `Only ${event.seatsAvailable} seat(s) available for "${event.name}"`
      );
    }

    const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
    const bookedAt = new Date().toISOString();

    const result = this.bookingRepository.createBookingAtomic({
      userId,
      eventId,
      tickets,
      totalPrice,
      bookedAt,
    });

    if (!result) {
      throw new ConflictError('Insufficient seats available to complete booking');
    }

    return result;
  }

  addSeats(eventId: number, rawSeats: unknown): EventRecord {
    const seats = this.requirePositiveInteger(rawSeats, 'Seats');
    const updated = this.eventRepository.addSeats(eventId, seats);
    if (!updated) {
      throw new NotFoundError(`Event with ID ${eventId} was not found`);
    }
    return updated;
  }

  getMyBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserId(userId);
  }

  cancelBooking(userId: number, bookingId: number): CancelBookingResult {
    const booking = this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError(`Booking with ID ${bookingId} was not found`);
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('Only the user who made this booking can cancel it');
    }

    if (booking.status === 'cancelled') {
      throw new ConflictError('Booking is already cancelled');
    }

    const event = this.eventRepository.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError(`Event with ID ${booking.eventId} was not found`);
    }

    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    const result = this.bookingRepository.cancelBookingAtomic(bookingId);
    if (!result) {
      throw new ConflictError('Booking is already cancelled');
    }

    return result;
  }

  private requirePositiveInteger(value: unknown, label: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw new BadRequestError(`${label} must be a whole number of at least 1`);
    }
    return value;
  }
}

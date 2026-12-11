import { DatabaseSync } from 'node:sqlite';
import {
  BookingRecord,
  BookingStatus,
  BookingWithEvent,
  BookTicketsResult,
  CancelBookingResult,
  EventRecord,
  IBookingRepository,
} from '../types/models';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
  ticket_price: number;
}

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

/**
 * SQLite persistence implementation for bookings, using explicit transactions
 * to guarantee atomic seat reservation and cancellation restoration.
 */
export class SqliteBookingRepository implements IBookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  private mapBooking(row: BookingRow): BookingRecord {
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      totalPrice: row.total_price,
      bookedAt: row.booked_at,
      status: row.status,
    };
  }

  private mapEvent(row: EventRow): EventRecord {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  createBookingAtomic(input: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
    bookedAt: string;
  }): BookTicketsResult | null {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const updatedAt = new Date().toISOString();
      const seatUpdate = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?, updated_at = ?
           WHERE id = ? AND seats_available >= ?`
        )
        .run(input.tickets, updatedAt, input.eventId, input.tickets);

      if (Number(seatUpdate.changes) === 0) {
        this.db.exec('ROLLBACK');
        return null;
      }

      const insertResult = this.db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(input.userId, input.eventId, input.tickets, input.totalPrice, input.bookedAt);

      const bookingId = Number(insertResult.lastInsertRowid);
      const eventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(input.eventId) as unknown as EventRow;

      this.db.exec('COMMIT');

      return {
        booking: {
          id: bookingId,
          userId: input.userId,
          eventId: input.eventId,
          tickets: input.tickets,
          totalPrice: input.totalPrice,
          bookedAt: input.bookedAt,
          status: 'confirmed',
        },
        event: this.mapEvent(eventRow),
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  findById(id: number): BookingRecord | null {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(id) as BookingRow | undefined;
    return row ? this.mapBooking(row) : null;
  }

  findByUserId(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*,
                e.event_code,
                e.name AS event_name,
                e.venue,
                e.category,
                e.date_time AS event_date_time,
                e.ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId) as unknown as BookingWithEventRow[];

    return rows.map((row) => ({
      ...this.mapBooking(row),
      eventCode: row.event_code,
      eventName: row.event_name,
      venue: row.venue,
      category: row.category,
      eventDateTime: row.event_date_time,
      ticketPrice: row.ticket_price,
    }));
  }

  cancelBookingAtomic(bookingId: number): CancelBookingResult | null {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const bookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(bookingId) as BookingRow | undefined;

      if (!bookingRow || bookingRow.status === 'cancelled') {
        this.db.exec('ROLLBACK');
        return null;
      }

      this.db
        .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?")
        .run(bookingId);

      const updatedAt = new Date().toISOString();
      this.db
        .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
        .run(bookingRow.tickets, updatedAt, bookingRow.event_id);

      const updatedEventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(bookingRow.event_id) as unknown as EventRow;

      this.db.exec('COMMIT');

      return {
        booking: {
          ...this.mapBooking(bookingRow),
          status: 'cancelled',
        },
        event: this.mapEvent(updatedEventRow),
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }
}

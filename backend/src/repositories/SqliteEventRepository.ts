import { DatabaseSync, SQLInputValue } from 'node:sqlite';
import {
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput,
} from '../types/models';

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
 * SQLite persistence implementation for events and seat inventory queries.
 */
export class SqliteEventRepository implements IEventRepository {
  constructor(private readonly db: DatabaseSync) {}

  private mapRow(row: EventRow): EventRecord {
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

  create(input: CreateEventInput): EventRecord {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(
      `INSERT INTO events (
        event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(
      input.eventCode,
      input.name,
      input.venue,
      input.category,
      input.dateTime,
      input.ticketPrice,
      input.seatsAvailable,
      now,
      now
    );

    return {
      id: Number(result.lastInsertRowid),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
  }

  findById(id: number): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE LOWER(event_code) = LOWER(?)')
      .get(eventCode) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findUpcoming(nowIso: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso) as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  findAll(): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events ORDER BY date_time ASC')
      .all() as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: SQLInputValue[] = [];

    if (filters.upcomingOnly && filters.nowIso) {
      conditions.push('date_time > ?');
      params.push(filters.nowIso);
    }
    if (filters.name) {
      conditions.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }
    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  update(id: number, input: UpdateEventInput): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const updatedAt = new Date().toISOString();
    const next = {
      eventCode: input.eventCode ?? existing.eventCode,
      name: input.name ?? existing.name,
      venue: input.venue ?? existing.venue,
      category: input.category ?? existing.category,
      dateTime: input.dateTime ?? existing.dateTime,
      ticketPrice: input.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: input.seatsAvailable ?? existing.seatsAvailable,
    };

    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
             ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        next.eventCode,
        next.name,
        next.venue,
        next.category,
        next.dateTime,
        next.ticketPrice,
        next.seatsAvailable,
        updatedAt,
        id
      );

    return {
      ...existing,
      ...next,
      updatedAt,
    };
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  addSeats(id: number, seatsToAdd: number): EventRecord | null {
    const updatedAt = new Date().toISOString();
    const result = this.db
      .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
      .run(seatsToAdd, updatedAt, id);

    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(id);
  }
}

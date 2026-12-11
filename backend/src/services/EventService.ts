import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError';
import {
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput,
} from '../types/models';

export interface SearchQueryInput {
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
  includePast?: unknown;
}

/**
 * Encapsulates event management business rules, input validation, and search normalization.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  createEvent(raw: Record<string, unknown>): EventRecord {
    const eventCode = this.requireNonEmptyString(raw.eventCode, 'Event code');
    const name = this.requireNonEmptyString(raw.name, 'Event name');
    const venue = this.requireNonEmptyString(raw.venue, 'Venue');
    const category = this.requireNonEmptyString(raw.category, 'Category').toLowerCase();
    const dateTime = this.parseIsoDateTime(raw.dateTime, 'Event date and time');
    const ticketPrice = this.parseNonNegativeNumber(raw.ticketPrice, 'Ticket price');
    const seatsAvailable = this.parseNonNegativeInteger(raw.seatsAvailable, 'Seats available');

    const duplicate = this.eventRepository.findByCode(eventCode);
    if (duplicate) {
      throw new ConflictError(`An event with event code "${eventCode}" already exists`);
    }

    const input: CreateEventInput = {
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
    };

    return this.eventRepository.create(input);
  }

  getUpcomingEvents(includePast = false): EventRecord[] {
    if (includePast) {
      return this.eventRepository.findAll();
    }
    return this.eventRepository.findUpcoming(new Date().toISOString());
  }

  searchEvents(query: SearchQueryInput): EventRecord[] {
    const filters: EventSearchFilters = {};

    if (typeof query.name === 'string' && query.name.trim()) {
      filters.name = query.name.trim();
    }
    if (typeof query.venue === 'string' && query.venue.trim()) {
      filters.venue = query.venue.trim();
    }
    if (typeof query.category === 'string' && query.category.trim()) {
      filters.category = query.category.trim().toLowerCase();
    }
    if (typeof query.startDate === 'string' && query.startDate.trim()) {
      filters.startDate = this.parseIsoDateTime(query.startDate.trim(), 'startDate');
    }
    if (typeof query.endDate === 'string' && query.endDate.trim()) {
      const rawEnd = query.endDate.trim();
      const normalized = /^\d{4}-\d{2}-\d{2}$/.test(rawEnd) ? `${rawEnd}T23:59:59.999Z` : rawEnd;
      filters.endDate = this.parseIsoDateTime(normalized, 'endDate');
    }
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      throw new BadRequestError('startDate cannot be later than endDate');
    }

    if (query.minPrice !== undefined && query.minPrice !== '') {
      filters.minPrice = this.parseNonNegativeNumber(Number(query.minPrice), 'minPrice');
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filters.maxPrice = this.parseNonNegativeNumber(Number(query.maxPrice), 'maxPrice');
    }
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new BadRequestError('minPrice cannot exceed maxPrice');
    }

    const includePast = query.includePast === 'true' || query.includePast === true;
    if (!includePast && !filters.startDate && !filters.endDate) {
      filters.upcomingOnly = true;
      filters.nowIso = new Date().toISOString();
    }

    return this.eventRepository.search(filters);
  }

  updateEvent(id: number, raw: Record<string, unknown>): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Event with ID ${id} was not found`);
    }

    const updates: UpdateEventInput = {};

    if (raw.eventCode !== undefined) {
      const nextCode = this.requireNonEmptyString(raw.eventCode, 'Event code');
      const codeOwner = this.eventRepository.findByCode(nextCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`An event with event code "${nextCode}" already exists`);
      }
      updates.eventCode = nextCode;
    }

    if (raw.name !== undefined) {
      updates.name = this.requireNonEmptyString(raw.name, 'Event name');
    }
    if (raw.venue !== undefined) {
      updates.venue = this.requireNonEmptyString(raw.venue, 'Venue');
    }
    if (raw.category !== undefined) {
      updates.category = this.requireNonEmptyString(raw.category, 'Category').toLowerCase();
    }
    if (raw.dateTime !== undefined) {
      updates.dateTime = this.parseIsoDateTime(raw.dateTime, 'Event date and time');
    }
    if (raw.ticketPrice !== undefined) {
      updates.ticketPrice = this.parseNonNegativeNumber(raw.ticketPrice, 'Ticket price');
    }
    if (raw.seatsAvailable !== undefined) {
      updates.seatsAvailable = this.parseNonNegativeInteger(raw.seatsAvailable, 'Seats available');
    }

    const updated = this.eventRepository.update(id, updates);
    if (!updated) {
      throw new NotFoundError(`Event with ID ${id} was not found`);
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Event with ID ${id} was not found`);
    }
  }

  private requireNonEmptyString(value: unknown, label: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadRequestError(`${label} is required`);
    }
    return value.trim();
  }

  private parseIsoDateTime(value: unknown, label: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadRequestError(`${label} is required`);
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestError(`${label} must be a valid date and time`);
    }
    return parsed.toISOString();
  }

  private parseNonNegativeNumber(value: unknown, label: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new BadRequestError(`${label} must be a non-negative number`);
    }
    return Number(value.toFixed(2));
  }

  private parseNonNegativeInteger(value: unknown, label: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new BadRequestError(`${label} must be a whole number of at least 0`);
    }
    return value;
  }
}

export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface EventRecord {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingRecord {
  eventCode: string;
  eventName: string;
  venue: string;
  category: string;
  eventDateTime: string;
  ticketPrice: number;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  upcomingOnly?: boolean;
  nowIso?: string;
}

export interface BookTicketsResult {
  booking: BookingRecord;
  event: EventRecord;
}

export interface CancelBookingResult {
  booking: BookingRecord;
  event: EventRecord;
}

export interface IBookingRepository {
  createBookingAtomic(input: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
    bookedAt: string;
  }): BookTicketsResult | null;
  findById(id: number): BookingRecord | null;
  findByUserId(userId: number): BookingWithEvent[];
  cancelBookingAtomic(bookingId: number): CancelBookingResult | null;
}

export interface IUserRepository {
  findByEmail(email: string): User | null;
  findById(id: number): User | null;
  create(input: { name: string; email: string; passwordHash: string; role: UserRole }): User;
}

export interface IEventRepository {
  create(input: CreateEventInput): EventRecord;
  findById(id: number): EventRecord | null;
  findByCode(eventCode: string): EventRecord | null;
  findUpcoming(nowIso: string): EventRecord[];
  findAll(): EventRecord[];
  search(filters: EventSearchFilters): EventRecord[];
  update(id: number, input: UpdateEventInput): EventRecord | null;
  delete(id: number): boolean;
  addSeats(id: number, seatsToAdd: number): EventRecord | null;
}

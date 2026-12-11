import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TestContext } from './helpers/testApp';

async function registerUser(
  ctx: TestContext,
  role: 'user' | 'admin',
  label: string
): Promise<{ token: string; userId: number }> {
  const payload: Record<string, string> = {
    name: `${label} User`,
    email: `${label}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    password: 'Password123',
    role,
  };
  if (role === 'admin') {
    payload.adminInviteCode = 'TEST-ADMIN-SECRET';
  }
  const res = await request(ctx.app).post('/api/auth/register').send(payload);
  return { token: res.body.token as string, userId: res.body.user.id as number };
}

function futureDate(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seats API (/api/events/:id/book, /add-seats, /api/bookings)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userAToken: string;
  let userAId: number;
  let userBToken: string;
  let upcomingEventId: number;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await registerUser(ctx, 'admin', 'admin')).token;
    const userA = await registerUser(ctx, 'user', 'userA');
    userAToken = userA.token;
    userAId = userA.userId;
    userBToken = (await registerUser(ctx, 'user', 'userB')).token;

    const eventRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-100',
        name: 'Jazz Night Live',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: futureDate(10),
        ticketPrice: 45.5,
        seatsAvailable: 10,
      });

    upcomingEventId = eventRes.body.event.id as number;
  });

  afterEach(() => {
    ctx.close();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice snapshot, stores confirmed booking, and decrements seats', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        id: expect.any(Number),
        userId: userAId,
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 136.5,
        status: 'confirmed',
        bookedAt: expect.any(String),
      });
      expect(bookRes.body.event.seatsAvailable).toBe(7);

      // Verify historical totalPrice is preserved even if admin later changes ticketPrice
      await request(ctx.app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99 });

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userAToken}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].totalPrice).toBe(136.5);
    });

    it('rejects invalid ticket counts (0, negative, float, string) without changing seatsAvailable', async () => {
      for (const invalid of [0, -2, 1.5, '2', null, undefined]) {
        const res = await request(ctx.app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userAToken}`)
          .send({ tickets: invalid });
        expect(res.status).toBe(400);
      }

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userAToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seatsAvailable without changing seatsAvailable', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/seat/i);

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userAToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('rejects booking an event whose date and time have already passed', async () => {
      const pastEventRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-EVT',
          name: 'Yesterday Show',
          venue: 'Old Theater',
          category: 'theatre',
          dateTime: pastDate(1),
          ticketPrice: 30,
          seatsAvailable: 20,
        });

      const pastId = pastEventRes.body.event.id as number;
      const bookRes = await request(ctx.app)
        .post(`/api/events/${pastId}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(400);
      expect(bookRes.body.error).toMatch(/past|started/i);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const res = await request(ctx.app)
        .post('/api/events/99999/book')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 1 });
      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and rejects non-admin or invalid seat counts', async () => {
      const nonAdmin = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ seats: 25 });
      expect(nonAdmin.status).toBe(403);

      const badSeats = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badSeats.status).toBe(400);

      const addRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(addRes.status).toBe(200);
      expect(addRes.body.event.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('lists only the authenticated user bookings with event details', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });

      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ tickets: 1 });

      const userABookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(userABookings.status).toBe(200);
      expect(userABookings.body.bookings).toHaveLength(1);
      expect(userABookings.body.bookings[0]).toMatchObject({
        tickets: 2,
        status: 'confirmed',
        eventCode: 'BOOK-100',
        eventName: 'Jazz Night Live',
        venue: 'Blue Note Hall',
      });
    });

    it('cancels a booking, restores seats, prevents double cancellation, and blocks other users', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as number;

      // User B and Admin cannot cancel User A's booking
      const otherUserCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userBToken}`);
      expect(otherUserCancel.status).toBe(403);

      const adminCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);

      // User A cancels their booking
      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userAToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect(cancelRes.body.event.seatsAvailable).toBe(10);

      // Cancelling twice must be rejected and seats must not change
      const secondCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userAToken}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userAToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('prevents cancelling a booking once the event has started', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id as number;

      // Simulate event time passing by updating event dateTime to the past
      await request(ctx.app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastDate(1) });

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userAToken}`);
      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});

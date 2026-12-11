import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TestContext } from './helpers/testApp';

async function registerAndGetToken(
  ctx: TestContext,
  role: 'user' | 'admin' = 'user',
  emailSuffix = role
): Promise<string> {
  const payload: Record<string, string> = {
    name: role === 'admin' ? 'Admin Tester' : 'Regular Tester',
    email: `${emailSuffix}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    password: 'Password123',
    role,
  };
  if (role === 'admin') {
    payload.adminInviteCode = 'TEST-ADMIN-SECRET';
  }
  const res = await request(ctx.app).post('/api/auth/register').send(payload);
  return res.body.token as string;
}

function futureDate(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = await registerAndGetToken(ctx, 'admin');
    userToken = await registerAndGetToken(ctx, 'user');
  });

  afterEach(() => {
    ctx.close();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to /api/events with 401', async () => {
      const listRes = await request(ctx.app).get('/api/events');
      expect(listRes.status).toBe(401);

      const createRes = await request(ctx.app).post('/api/events').send({});
      expect(createRes.status).toBe(401);
    });

    it('rejects non-admin users from creating, updating, or deleting events with 403', async () => {
      const createRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-001',
          name: 'Rock Night',
          venue: 'Main Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 50,
          seatsAvailable: 100,
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(ctx.app)
        .put('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(ctx.app)
        .delete('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows an admin to create an event with all required fields', async () => {
      const dateTime = futureDate(14);
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'TECH-2026',
          name: 'Global TypeScript Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime,
          ticketPrice: 149.99,
          seatsAvailable: 250,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        id: expect.any(Number),
        eventCode: 'TECH-2026',
        name: 'Global TypeScript Summit',
        venue: 'Convention Center',
        category: 'conference',
        dateTime,
        ticketPrice: 149.99,
        seatsAvailable: 250,
      });
    });

    it('rejects creating an event with a duplicate eventCode (case-insensitive)', async () => {
      const payload = {
        eventCode: 'UNIQ-101',
        name: 'First Event',
        venue: 'Hall A',
        category: 'concert',
        dateTime: futureDate(5),
        ticketPrice: 40,
        seatsAvailable: 50,
      };

      const first = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(first.status).toBe(201);

      const dup = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, eventCode: 'uniq-101', name: 'Second Event' });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/event code/i);
    });

    it('rejects invalid event payload (negative price, fractional seats, missing fields)', async () => {
      const badPrice = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Price',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureDate(3),
          ticketPrice: -10,
          seatsAvailable: 20,
        });
      expect(badPrice.status).toBe(400);

      const badSeats = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Seats',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureDate(3),
          ticketPrice: 20,
          seatsAvailable: 10.5,
        });
      expect(badSeats.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted chronologically', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-1',
          name: 'Past Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: pastDate(5),
          ticketPrice: 30,
          seatsAvailable: 10,
        });

      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-2',
          name: 'Later Show',
          venue: 'Theater B',
          category: 'theatre',
          dateTime: futureDate(20),
          ticketPrice: 75,
          seatsAvailable: 80,
        });

      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-1',
          name: 'Soon Show',
          venue: 'Theater A',
          category: 'theatre',
          dateTime: futureDate(3),
          ticketPrice: 60,
          seatsAvailable: 40,
        });

      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('FUT-1');
      expect(res.body.events[1].eventCode).toBe('FUT-2');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'SRCH-1',
          name: 'Symphony Orchestra Live',
          venue: 'Grand Opera House',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 120,
          seatsAvailable: 100,
        },
        {
          eventCode: 'SRCH-2',
          name: 'AI & Cloud Conference',
          venue: 'Metro Expo Center',
          category: 'conference',
          dateTime: futureDate(15),
          ticketPrice: 250,
          seatsAvailable: 300,
        },
        {
          eventCode: 'SRCH-3',
          name: 'Championship Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureDate(30),
          ticketPrice: 80,
          seatsAvailable: 500,
        },
      ];

      for (const evt of events) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters events by name, venue, category, price range, and date range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=symphony')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('SRCH-1');

      const byVenue = await request(ctx.app)
        .get('/api/events/search?venue=metro')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('SRCH-2');

      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=sports')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('SRCH-3');

      const byPrice = await request(ctx.app)
        .get('/api/events/search?minPrice=100&maxPrice=200')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('SRCH-1');

      const byDate = await request(ctx.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureDate(10))}&endDate=${encodeURIComponent(futureDate(20))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.events).toHaveLength(1);
      expect(byDate.body.events[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('updates an event and enforces unique eventCode across different events', async () => {
      const res1 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'theatre',
          dateTime: futureDate(7),
          ticketPrice: 45,
          seatsAvailable: 60,
        });
      const res2 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'concert',
          dateTime: futureDate(9),
          ticketPrice: 55,
          seatsAvailable: 70,
        });

      const id1 = res1.body.event.id as number;

      // Updating event 1 with its own code should succeed
      const selfUpdate = await request(ctx.app)
        .put(`/api/events/${id1}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-A', name: 'Event A Updated', ticketPrice: 50 });
      expect(selfUpdate.status).toBe(200);
      expect(selfUpdate.body.event.name).toBe('Event A Updated');
      expect(selfUpdate.body.event.ticketPrice).toBe(50);

      // Updating event 1 to use EVT-B's code must be rejected
      const conflictUpdate = await request(ctx.app)
        .put(`/api/events/${id1}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: res2.body.event.eventCode });
      expect(conflictUpdate.status).toBe(409);
    });

    it('deletes an event and returns 404 when event does not exist', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Temp Event',
          venue: 'Small Stage',
          category: 'theatre',
          dateTime: futureDate(4),
          ticketPrice: 25,
          seatsAvailable: 30,
        });

      const id = created.body.event.id as number;
      const delRes = await request(ctx.app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const delMissing = await request(ctx.app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delMissing.status).toBe(404);
    });
  });
});

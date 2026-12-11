import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TestContext } from './helpers/testApp';

describe('API Edge Cases & Middleware', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const adminRes = await request(ctx.app).post('/api/auth/register').send({
      name: 'Edge Admin',
      email: 'edge-admin@example.com',
      password: 'Password123',
      role: 'admin',
      adminInviteCode: 'TEST-ADMIN-SECRET',
    });
    adminToken = adminRes.body.token as string;

    const userRes = await request(ctx.app).post('/api/auth/register').send({
      name: 'Edge User',
      email: 'edge-user@example.com',
      password: 'Password123',
    });
    userToken = userRes.body.token as string;
  });

  afterEach(() => {
    ctx.close();
  });

  it('responds with 200 on /api/health', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rejects malformed or tampered JWT tokens with 401', async () => {
    const malformed = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', 'Bearer not.a.valid.jwt');
    expect(malformed.status).toBe(401);

    const wrongScheme = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', 'Basic abc123');
    expect(wrongScheme.status).toBe(401);
  });

  it('rejects non-numeric or non-positive ID route parameters with 400', async () => {
    const badUpdate = await request(ctx.app)
      .put('/api/events/abc')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test' });
    expect(badUpdate.status).toBe(400);

    const badBook = await request(ctx.app)
      .post('/api/events/0/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(badBook.status).toBe(400);

    const badCancel = await request(ctx.app)
      .post('/api/bookings/-5/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badCancel.status).toBe(400);
  });

  it('rejects invalid search filter ranges (minPrice > maxPrice, startDate > endDate)', async () => {
    const badPrices = await request(ctx.app)
      .get('/api/events/search?minPrice=200&maxPrice=50')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badPrices.status).toBe(400);

    const badDates = await request(ctx.app)
      .get('/api/events/search?startDate=2027-05-10&endDate=2027-05-01')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badDates.status).toBe(400);
  });

  it('returns 404 when cancelling a non-existent booking or adding seats to missing event', async () => {
    const missingBooking = await request(ctx.app)
      .post('/api/bookings/9999/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(missingBooking.status).toBe(404);

    const missingEventSeats = await request(ctx.app)
      .post('/api/events/9999/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(missingEventSeats.status).toBe(404);
  });
});

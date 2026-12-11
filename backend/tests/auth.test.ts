import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TestContext } from './helpers/testApp';

describe('Authentication API (/api/auth)', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.close();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new standard user and returns a JWT without leaking password hash', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'alice@example.com',
          password: 'Password123',
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        id: expect.any(Number),
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('registers an admin user when a valid adminInviteCode is provided', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Admin User',
          email: 'admin@example.com',
          password: 'AdminPassword123',
          role: 'admin',
          adminInviteCode: 'TEST-ADMIN-SECRET',
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('admin');
      expect(res.body.token).toEqual(expect.any(String));
    });

    it('rejects self-registration as admin without a valid adminInviteCode', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Sneaky User',
          email: 'sneaky@example.com',
          password: 'Password123',
          role: 'admin',
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/admin/i);
    });

    it('rejects duplicate email registration (case-insensitive)', async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice',
          email: 'Alice@Example.com',
          password: 'Password123',
        });

      const dupRes = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Two',
          email: 'alice@example.com',
          password: 'Password456',
        });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid registration input (missing fields, bad email, short password)', async () => {
      const badEmail = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'not-an-email', password: 'Password123' });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: '123' });
      expect(shortPass.status).toBe(400);

      const emptyName = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: '   ', email: 'bob@example.com', password: 'Password123' });
      expect(emptyName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Charlie',
          email: 'charlie@example.com',
          password: 'SecretPassword1',
        });
    });

    it('logs in with valid credentials and returns user info and JWT', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({
          email: 'CHARLIE@example.com',
          password: 'SecretPassword1',
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'user',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects invalid password with 401', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({
          email: 'charlie@example.com',
          password: 'WrongPassword',
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects unknown email with 401', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({
          email: 'nobody@example.com',
          password: 'SecretPassword1',
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects missing credentials with 400', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: '' });

      expect(res.status).toBe(400);
    });
  });
});

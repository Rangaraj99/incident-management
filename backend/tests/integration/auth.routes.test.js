const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');

const validSignup = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'password123' };

describe('auth routes', () => {
  let ctx;

  beforeEach(() => { ctx = buildTestApp(); });
  afterEach(() => ctx.cleanup());

  describe('POST /api/auth/signup', () => {
    test('creates an account and returns a user plus token', async () => {
      const res = await request(ctx.app).post('/api/auth/signup').send(validSignup);
      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ name: validSignup.name, email: validSignup.email, role: 'admin' });
      expect(res.body.user.password_hash).toBeUndefined();
      expect(typeof res.body.token).toBe('string');
    });

    test('the first account is admin, the second is a member', async () => {
      await request(ctx.app).post('/api/auth/signup').send(validSignup);
      const second = await request(ctx.app).post('/api/auth/signup').send({ ...validSignup, email: 'grace@example.com' });
      expect(second.body.user.role).toBe('member');
    });

    test('rejects a duplicate email with 409', async () => {
      await request(ctx.app).post('/api/auth/signup').send(validSignup);
      const res = await request(ctx.app).post('/api/auth/signup').send(validSignup);
      expect(res.status).toBe(409);
    });

    test('rejects an invalid email with 400', async () => {
      const res = await request(ctx.app).post('/api/auth/signup').send({ ...validSignup, email: 'not-an-email' });
      expect(res.status).toBe(400);
    });

    test('rejects a short password with 400', async () => {
      const res = await request(ctx.app).post('/api/auth/signup').send({ ...validSignup, password: 'short' });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    test('logs in with correct credentials', async () => {
      await request(ctx.app).post('/api/auth/signup').send(validSignup);
      const res = await request(ctx.app).post('/api/auth/login').send({ email: validSignup.email, password: validSignup.password });
      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe(validSignup.email);
      expect(typeof res.body.token).toBe('string');
    });

    test('rejects an unknown email with 401', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'password123' });
      expect(res.status).toBe(401);
    });

    test('rejects an incorrect password with 401', async () => {
      await request(ctx.app).post('/api/auth/signup').send(validSignup);
      const res = await request(ctx.app).post('/api/auth/login').send({ email: validSignup.email, password: 'wrong-password' });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    test('rejects a request with no token with 401', async () => {
      const res = await request(ctx.app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    test('returns the current user for a valid token', async () => {
      const signup = await request(ctx.app).post('/api/auth/signup').send(validSignup);
      const res = await request(ctx.app).get('/api/auth/me').set('Authorization', `Bearer ${signup.body.token}`);
      expect(res.status).toBe(200);
      expect(res.body.email).toBe(validSignup.email);
    });
  });

  describe('POST /api/auth/logout', () => {
    test('returns 204', async () => {
      const res = await request(ctx.app).post('/api/auth/logout');
      expect(res.status).toBe(204);
    });
  });
});

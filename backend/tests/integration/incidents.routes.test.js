const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');
const { signupUser, authedRequest } = require('../helpers/authTestUtils');

const validPayload = { title: 'Server down', description: 'Prod server returning 500s', severity: 'high' };

describe('incidents routes', () => {
  let ctx;
  let asAdmin;
  let asMember;

  beforeEach(async () => {
    ctx = buildTestApp();
    const admin = await signupUser(ctx.app); // first signup in a fresh db -> admin
    const member = await signupUser(ctx.app);
    asAdmin = authedRequest(ctx.app, admin.token);
    asMember = authedRequest(ctx.app, member.token);
  });
  afterEach(() => ctx.cleanup());

  describe('authentication', () => {
    test('rejects a request with no token with 401', async () => {
      const res = await request(ctx.app).get('/api/incidents');
      expect(res.status).toBe(401);
    });

    test('rejects a request with an invalid token with 401', async () => {
      const res = await request(ctx.app).get('/api/incidents').set('Authorization', 'Bearer not-a-real-token');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/incidents', () => {
    test('creates an incident and returns 201', async () => {
      const res = await asAdmin.post('/api/incidents').send(validPayload);
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ status: 'open', title: validPayload.title });
      expect(res.body.id).toBeGreaterThan(0);
      expect(res.body.created_by_name).toBe('Test User');
    });

    test('rejects an invalid severity with 400 and field detail', async () => {
      const res = await asAdmin.post('/api/incidents').send({ ...validPayload, severity: 'extreme' });
      expect(res.status).toBe(400);
      expect(res.body.error.details).toBeTruthy();
    });

    test('rejects a missing title with 400', async () => {
      const res = await asAdmin.post('/api/incidents').send({ description: 'desc only', severity: 'low' });
      expect(res.status).toBe(400);
    });

    test('replays the same incident when Idempotency-Key is repeated', async () => {
      const first = await asAdmin.post('/api/incidents').set('Idempotency-Key', 'abc-123').send(validPayload);
      const second = await asAdmin.post('/api/incidents').set('Idempotency-Key', 'abc-123').send({ ...validPayload, title: 'ignored' });

      expect(first.status).toBe(201);
      expect(second.status).toBe(200);
      expect(second.body.id).toBe(first.body.id);
      expect(second.body.title).toBe(validPayload.title);
    });
  });

  describe('GET /api/incidents', () => {
    test('filters by severity and status independently and combined', async () => {
      const a = await asAdmin.post('/api/incidents').send({ ...validPayload, severity: 'critical' });
      await asAdmin.post('/api/incidents').send({ ...validPayload, severity: 'low' });
      await asAdmin.patch(`/api/incidents/${a.body.id}/status`).send({ status: 'in_progress' });

      const bySeverity = await asAdmin.get('/api/incidents?severity=critical');
      expect(bySeverity.body.data).toHaveLength(1);

      const byStatus = await asAdmin.get('/api/incidents?status=open');
      expect(byStatus.body.data).toHaveLength(1);

      const combined = await asAdmin.get('/api/incidents?severity=critical&status=in_progress');
      expect(combined.body.data).toHaveLength(1);
    });

    test('rejects an unknown severity filter with 400 instead of ignoring it', async () => {
      const res = await asAdmin.get('/api/incidents?severity=nonsense');
      expect(res.status).toBe(400);
    });

    test('paginates and a page beyond available data returns an empty array with correct total', async () => {
      for (let i = 0; i < 12; i += 1) {
        await asAdmin.post('/api/incidents').send(validPayload);
      }

      const page1 = await asAdmin.get('/api/incidents?page=1&pageSize=5');
      expect(page1.body.data).toHaveLength(5);
      expect(page1.body.total).toBe(12);

      const farPage = await asAdmin.get('/api/incidents?page=99&pageSize=5');
      expect(farPage.status).toBe(200);
      expect(farPage.body.data).toEqual([]);
      expect(farPage.body.total).toBe(12);
    });

    test('caps pageSize at the max even if a larger value is requested', async () => {
      const res = await asAdmin.get('/api/incidents?pageSize=500');
      expect(res.status).toBe(400); // pageSize > 100 fails schema validation
    });
  });

  describe('GET /api/incidents/:id', () => {
    test('returns 404 for a nonexistent incident', async () => {
      const res = await asAdmin.get('/api/incidents/99999');
      expect(res.status).toBe(404);
    });

    test('returns the incident for a valid id', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asAdmin.get(`/api/incidents/${created.body.id}`);
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(created.body.id);
    });
  });

  describe('PATCH /api/incidents/:id/status', () => {
    test('applies an allowed transition and records the acting user', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asAdmin.patch(`/api/incidents/${created.body.id}/status`).send({ status: 'in_progress' });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('in_progress');
      expect(res.body.updated_by_name).toBe('Test User');
    });

    test('a member (non-admin) can also transition status', async () => {
      const created = await asMember.post('/api/incidents').send(validPayload);
      const res = await asMember.patch(`/api/incidents/${created.body.id}/status`).send({ status: 'in_progress' });
      expect(res.status).toBe(200);
    });

    test('rejects an illegal transition with 409, not 200', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asAdmin.patch(`/api/incidents/${created.body.id}/status`).send({ status: 'resolved' });
      expect(res.status).toBe(409);
    });

    test('returns 404 for a nonexistent incident, not a crash', async () => {
      const res = await asAdmin.patch('/api/incidents/99999/status').send({ status: 'open' });
      expect(res.status).toBe(404);
    });

    test('rejects an invalid status value with 400', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asAdmin.patch(`/api/incidents/${created.body.id}/status`).send({ status: 'archived' });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/incidents/:id/status-history', () => {
    test('records the creation entry, attributed to the creator, for a freshly created incident', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asAdmin.get(`/api/incidents/${created.body.id}/status-history`);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject([{ from_status: null, to_status: 'open', changed_by_name: 'Test User' }]);
    });

    test('reflects each subsequent status transition in order', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      await asAdmin.patch(`/api/incidents/${created.body.id}/status`).send({ status: 'in_progress' });
      await asAdmin.patch(`/api/incidents/${created.body.id}/status`).send({ status: 'resolved' });

      const res = await asAdmin.get(`/api/incidents/${created.body.id}/status-history`);
      expect(res.body.map((h) => [h.from_status, h.to_status])).toEqual([
        [null, 'open'],
        ['open', 'in_progress'],
        ['in_progress', 'resolved'],
      ]);
    });

    test('returns 404 for a nonexistent incident', async () => {
      const res = await asAdmin.get('/api/incidents/99999/status-history');
      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /api/incidents/:id/severity', () => {
    test('an admin can accept a new severity value', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asAdmin.patch(`/api/incidents/${created.body.id}/severity`).send({ severity: 'critical' });
      expect(res.status).toBe(200);
      expect(res.body.severity).toBe('critical');
      expect(res.body.updated_by_name).toBe('Test User');
    });

    test('a non-admin member is rejected with 403', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asMember.patch(`/api/incidents/${created.body.id}/severity`).send({ severity: 'critical' });
      expect(res.status).toBe(403);
    });

    test('rejects an invalid severity value with 400', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asAdmin.patch(`/api/incidents/${created.body.id}/severity`).send({ severity: 'extreme' });
      expect(res.status).toBe(400);
    });

    test('returns 404 for a nonexistent incident', async () => {
      const res = await asAdmin.patch('/api/incidents/99999/severity').send({ severity: 'low' });
      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/incidents/:id/ai-insights', () => {
    test('is isolated: a missing AI configuration returns 503 without crashing the server', async () => {
      const created = await asAdmin.post('/api/incidents').send(validPayload);
      const res = await asAdmin.post(`/api/incidents/${created.body.id}/ai-insights`);
      expect(res.status).toBe(503);
      expect(res.body.error.message).toMatch(/AI/i);

      // core CRUD still works right after the failed AI call
      const followUp = await asAdmin.get(`/api/incidents/${created.body.id}`);
      expect(followUp.status).toBe(200);
    });

    test('returns 404 for a nonexistent incident before attempting an AI call', async () => {
      const res = await asAdmin.post('/api/incidents/99999/ai-insights');
      expect(res.status).toBe(404);
    });
  });

  describe('rate limiting on write endpoints', () => {
    test('returns 429 after exceeding the write limit', async () => {
      const responses = [];
      for (let i = 0; i < 31; i += 1) {
        responses.push(await asAdmin.post('/api/incidents').send(validPayload));
      }
      const statuses = responses.map((r) => r.status);
      expect(statuses.filter((s) => s === 429).length).toBeGreaterThan(0);
      expect(statuses[statuses.length - 1]).toBe(429);
    }, 20000);

    test('read endpoints are not subject to the write rate limit', async () => {
      const responses = [];
      for (let i = 0; i < 31; i += 1) {
        responses.push(await asAdmin.get('/api/incidents'));
      }
      expect(responses.every((r) => r.status === 200)).toBe(true);
    }, 20000);
  });

  describe('unknown routes', () => {
    test('returns a structured 404, not an HTML error page', async () => {
      const res = await asAdmin.get('/api/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.error).toBeTruthy();
    });
  });
});

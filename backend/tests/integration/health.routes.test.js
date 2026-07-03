const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');

describe('GET /api/health', () => {
  let ctx;

  beforeAll(() => { ctx = buildTestApp(); });
  afterAll(() => ctx.cleanup());

  test('reports ok when the database is reachable', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'connected' });
  });
});

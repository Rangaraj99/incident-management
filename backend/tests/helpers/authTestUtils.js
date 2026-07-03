const request = require('supertest');

let counter = 0;

function uniqueEmail() {
  counter += 1;
  return `user${counter}-${Date.now()}@example.com`;
}

async function signupUser(app, overrides = {}) {
  const payload = {
    name: 'Test User',
    email: uniqueEmail(),
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/signup').send(payload);
  if (res.status !== 201) {
    throw new Error(`signupUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { token: res.body.token, user: res.body.user };
}

function authedRequest(app, token) {
  const withAuth = (method) => (url) => request(app)[method](url).set('Authorization', `Bearer ${token}`);
  return {
    get: withAuth('get'),
    post: withAuth('post'),
    patch: withAuth('patch'),
    delete: withAuth('delete'),
  };
}

module.exports = { signupUser, authedRequest, uniqueEmail };

const jwt = require('jsonwebtoken');
const { createTestDb } = require('../helpers/testDb');
const { createAuthService } = require('../../src/services/auth.service');
const { ConflictError, UnauthorizedError } = require('../../src/errors/AppError');
const config = require('../../src/config');

function makeService() {
  const db = createTestDb();
  return { db, service: createAuthService(db) };
}

const validSignup = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'password123' };

describe('auth.service', () => {
  describe('signup', () => {
    test('creates a user and returns a sanitized user plus a token', () => {
      const { service } = makeService();
      const { user, token } = service.signup(validSignup);

      expect(user.id).toBeGreaterThan(0);
      expect(user.email).toBe(validSignup.email);
      expect(user.password_hash).toBeUndefined();
      expect(typeof token).toBe('string');

      const payload = jwt.verify(token, config.jwt.secret);
      expect(payload.sub).toBe(user.id);
      expect(payload.role).toBe(user.role);
    });

    test('the first user to sign up becomes admin; subsequent users are members', () => {
      const { service } = makeService();
      const first = service.signup(validSignup).user;
      const second = service.signup({ ...validSignup, email: 'grace@example.com' }).user;

      expect(first.role).toBe('admin');
      expect(second.role).toBe('member');
    });

    test('rejects a duplicate email with ConflictError', () => {
      const { service } = makeService();
      service.signup(validSignup);
      expect(() => service.signup(validSignup)).toThrow(ConflictError);
    });

    test('hashes the password, never storing it in plain text', () => {
      const { service, db } = makeService();
      const { user } = service.signup(validSignup);
      const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id);
      expect(row.password_hash).not.toBe(validSignup.password);
    });
  });

  describe('login', () => {
    test('returns a sanitized user plus a token for correct credentials', () => {
      const { service } = makeService();
      service.signup(validSignup);
      const { user, token } = service.login({ email: validSignup.email, password: validSignup.password });

      expect(user.email).toBe(validSignup.email);
      expect(typeof token).toBe('string');
    });

    test('rejects an unknown email with UnauthorizedError', () => {
      const { service } = makeService();
      expect(() => service.login({ email: 'nobody@example.com', password: 'whatever1' })).toThrow(UnauthorizedError);
    });

    test('rejects an incorrect password with UnauthorizedError', () => {
      const { service } = makeService();
      service.signup(validSignup);
      expect(() => service.login({ email: validSignup.email, password: 'wrong-password' })).toThrow(UnauthorizedError);
    });
  });

  describe('getUserById', () => {
    test('returns a sanitized user for a known id', () => {
      const { service } = makeService();
      const { user } = service.signup(validSignup);
      const fetched = service.getUserById(user.id);
      expect(fetched.email).toBe(validSignup.email);
      expect(fetched.password_hash).toBeUndefined();
    });

    test('returns undefined for an unknown id', () => {
      const { service } = makeService();
      expect(service.getUserById(99999)).toBeUndefined();
    });
  });
});

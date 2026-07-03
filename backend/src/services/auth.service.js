const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { ConflictError, UnauthorizedError } = require('../errors/AppError');

const SALT_ROUNDS = 10;

function createAuthService(db) {
  function getUserByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  }

  function getUserById(id) {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  }

  function sanitizeUser(row) {
    if (!row) return row;
    const user = { ...row };
    delete user.password_hash;
    return user;
  }

  function generateToken(user) {
    return jwt.sign({ sub: user.id, role: user.role }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
  }

  function signup({ name, email, password }) {
    if (getUserByEmail(email)) {
      throw new ConflictError('An account with this email already exists');
    }

    const { count } = db.prepare('SELECT COUNT(*) as count FROM users').get();
    const role = count === 0 ? 'admin' : 'member';
    const passwordHash = bcrypt.hashSync(password, SALT_ROUNDS);
    const now = new Date().toISOString();

    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(name, email, passwordHash, role, now);

    const user = sanitizeUser(getUserById(result.lastInsertRowid));
    return { user, token: generateToken(user) };
  }

  function login({ email, password }) {
    const row = getUserByEmail(email);
    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = sanitizeUser(row);
    return { user, token: generateToken(user) };
  }

  return {
    signup,
    login,
    getUserById: (id) => sanitizeUser(getUserById(id)),
  };
}

module.exports = { createAuthService };

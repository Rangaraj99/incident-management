const rateLimit = require('express-rate-limit');

// Generous but present: signals abuse-vector awareness without getting in the
// way of normal usage. 30 writes/minute per IP.
function createWriteLimiter() {
  return rateLimit({
    windowMs: 60_000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { message: 'Too many requests, please try again later.' } },
  });
}

// Stricter than the write limiter: signup/login are prime targets for
// credential stuffing and signup spam. 10 attempts/5 minutes per IP.
function createAuthLimiter() {
  return rateLimit({
    windowMs: 5 * 60_000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { message: 'Too many attempts, please try again later.' } },
  });
}

module.exports = { createWriteLimiter, createAuthLimiter };

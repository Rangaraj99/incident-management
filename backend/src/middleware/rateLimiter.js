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

module.exports = { createWriteLimiter };

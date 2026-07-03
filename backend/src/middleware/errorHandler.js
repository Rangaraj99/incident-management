const { ZodError } = require('zod');
const { AppError } = require('../errors/AppError');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    if (req.log) req.log.warn({ err, statusCode: err.statusCode }, 'request failed');
    return res.status(err.statusCode).json({
      error: { message: err.message, details: err.details },
    });
  }

  if (err instanceof ZodError) {
    if (req.log) req.log.warn({ err }, 'unhandled zod validation error');
    return res.status(400).json({
      error: { message: 'Validation failed', details: err.flatten().fieldErrors },
    });
  }

  if (req.log) {
    req.log.error({ err }, 'unhandled error');
  }
  return res.status(500).json({ error: { message: 'Internal server error' } });
}

module.exports = { errorHandler };

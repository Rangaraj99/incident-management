// Express 4 doesn't forward rejected promises to the error middleware on its
// own; this wraps async route handlers so thrown/rejected errors reach next().
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { asyncHandler };

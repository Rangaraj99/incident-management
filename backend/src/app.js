const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const { httpLogger } = require('./logger');
const { createIncidentsService } = require('./services/incidents.service');
const { createAuthService } = require('./services/auth.service');
const { createIncidentsRouter } = require('./routes/incidents.routes');
const { createAuthRouter } = require('./routes/auth.routes');
const { createHealthRouter } = require('./routes/health.routes');
const { createWriteLimiter, createAuthLimiter } = require('./middleware/rateLimiter');
const { requireAuth } = require('./middleware/auth');
const { errorHandler } = require('./middleware/errorHandler');
const { NotFoundError } = require('./errors/AppError');

function createApp(db) {
  const app = express();
  const service = createIncidentsService(db);
  const authService = createAuthService(db);
  const writeLimiter = createWriteLimiter();
  const authLimiter = createAuthLimiter();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));
  app.use(httpLogger);

  app.use('/api/health', createHealthRouter(db));
  app.use('/api/auth', createAuthRouter(authService, authLimiter));
  app.use('/api/incidents', requireAuth, createIncidentsRouter(service, writeLimiter));

  app.use((req, res, next) => next(new NotFoundError(`No route for ${req.method} ${req.path}`)));
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

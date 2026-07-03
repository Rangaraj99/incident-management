const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const { httpLogger } = require('./logger');
const { createIncidentsService } = require('./services/incidents.service');
const { createIncidentsRouter } = require('./routes/incidents.routes');
const { createHealthRouter } = require('./routes/health.routes');
const { createWriteLimiter } = require('./middleware/rateLimiter');
const { errorHandler } = require('./middleware/errorHandler');
const { NotFoundError } = require('./errors/AppError');

function createApp(db) {
  const app = express();
  const service = createIncidentsService(db);
  const writeLimiter = createWriteLimiter();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));
  app.use(httpLogger);

  app.use('/api/health', createHealthRouter(db));
  app.use('/api/incidents', createIncidentsRouter(service, writeLimiter));

  app.use((req, res, next) => next(new NotFoundError(`No route for ${req.method} ${req.path}`)));
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

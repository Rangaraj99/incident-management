const config = require('./src/config');
const { logger } = require('./src/logger');
const { createConnection } = require('./src/db/connection');
const { createApp } = require('./src/app');

const db = createConnection();
const app = createApp(db);

const server = app.listen(config.port, () => {
  logger.info(`Incident management API listening on port ${config.port} (${config.nodeEnv})`);
});

function shutdown(signal) {
  logger.info(`Received ${signal}, shutting down`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

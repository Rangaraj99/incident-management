const pino = require('pino');
const pinoHttp = require('pino-http');
const config = require('./config');

const logger = pino({
  level: config.isTest ? 'silent' : config.logLevel,
});

const httpLogger = pinoHttp({
  logger,
  autoLogging: !config.isTest,
});

module.exports = { logger, httpLogger };

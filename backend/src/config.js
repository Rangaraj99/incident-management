const path = require('path');
const dotenv = require('dotenv');
const pino = require('pino');
const { z } = require('zod');

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DB_PATH: z.string().min(1).default('./data/incidents.db'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  AI_PROVIDER: z.enum(['anthropic', 'openai']).default('anthropic'),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default('claude-sonnet-5'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  JWT_SECRET: z.string().min(16).default('dev-only-insecure-secret-change-me'),
  JWT_EXPIRES_IN: z.string().default('7d'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // A standalone pino instance, not ./logger: that module depends on this
  // one for its log level, so importing it here would be circular.
  pino().fatal({ fieldErrors: parsed.error.flatten().fieldErrors }, 'Invalid environment configuration');
  process.exit(1);
}

const env = parsed.data;
const DEFAULT_JWT_SECRET = 'dev-only-insecure-secret-change-me';

if (env.NODE_ENV === 'production' && env.JWT_SECRET === DEFAULT_JWT_SECRET) {
  pino().fatal('JWT_SECRET must be set to a real secret in production');
  process.exit(1);
}

module.exports = {
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  isTest: env.NODE_ENV === 'test',
  dbPath: path.isAbsolute(env.DB_PATH) ? env.DB_PATH : path.resolve(__dirname, '..', env.DB_PATH),
  corsOrigins: env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
  logLevel: env.LOG_LEVEL,
  ai: {
    provider: env.AI_PROVIDER,
    timeoutMs: env.AI_TIMEOUT_MS,
    anthropic: { apiKey: env.ANTHROPIC_API_KEY || null, model: env.ANTHROPIC_MODEL },
    openai: { apiKey: env.OPENAI_API_KEY || null, model: env.OPENAI_MODEL },
  },
  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRES_IN,
  },
};

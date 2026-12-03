import { EnvironmentVariables } from './env.validation.js';
import { parseDurationToMs } from '../common/utils/duration.util.js';

export const buildConfig = (env: EnvironmentVariables) => ({
  nodeEnv: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  port: env.PORT,
  logLevel: env.LOG_LEVEL,
  corsOrigins: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
  databaseUrl: env.DATABASE_URL,
  redis: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    db: env.REDIS_DB,
    password: env.REDIS_PASSWORD || undefined,
  },
  cache: {
    catalogTtlSeconds: env.CATALOG_CACHE_TTL_SECONDS,
  },
  jwt: {
    accessSecret: env.JWT_ACCESS_SECRET,
    accessTtlMs: parseDurationToMs(env.JWT_ACCESS_TTL),
    refreshSecret: env.JWT_REFRESH_SECRET,
    refreshTtlMs: parseDurationToMs(env.JWT_REFRESH_TTL),
  },
  cookieSecure: env.COOKIE_SECURE,
  bcryptSaltRounds: env.BCRYPT_SALT_ROUNDS,
  throttle: {
    authTtlMs: env.THROTTLE_AUTH_TTL_SECONDS * 1000,
    authLimit: env.THROTTLE_AUTH_LIMIT,
  },
  upload: {
    dir: env.UPLOAD_DIR,
    maxSizeBytes: Math.round(env.UPLOAD_MAX_SIZE_MB * 1024 * 1024),
  },
  payment: {
    failureRate: env.MOCK_PAYMENT_FAILURE_RATE,
    delayMs: env.MOCK_PAYMENT_DELAY_MS,
  },
});

export type AppConfig = ReturnType<typeof buildConfig>;

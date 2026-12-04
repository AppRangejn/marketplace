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
  swaggerEnabled: env.SWAGGER_ENABLED,
  timeZone: env.APP_TIMEZONE,
  bcryptSaltRounds: env.BCRYPT_SALT_ROUNDS,
  throttle: {
    authTtlMs: env.THROTTLE_AUTH_TTL_SECONDS * 1000,
    authLimit: env.THROTTLE_AUTH_LIMIT,
    accountLimit: env.THROTTLE_ACCOUNT_LIMIT,
  },
  upload: {
    dir: env.UPLOAD_DIR,
    maxSizeBytes: Math.round(env.UPLOAD_MAX_SIZE_MB * 1024 * 1024),
  },
  storage: {
    driver: env.STORAGE_DRIVER,
    localDir: env.UPLOAD_DIR,
    s3: {
      bucket: env.S3_BUCKET ?? '',
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT || undefined,
      accessKeyId: env.S3_ACCESS_KEY_ID || undefined,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY || undefined,
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
    },
    publicUrl: env.S3_PUBLIC_URL?.replace(/\/+$/, '') || undefined,
  },
  payment: {
    failureRate: env.MOCK_PAYMENT_FAILURE_RATE,
    delayMs: env.MOCK_PAYMENT_DELAY_MS,
    timeoutMs: env.PAYMENT_TIMEOUT_MINUTES * 60_000,
  },
});

export type AppConfig = ReturnType<typeof buildConfig>;

import { Logger } from '@nestjs/common';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

const NODE_ENVS = ['development', 'production', 'test'] as const;
const LOG_LEVELS = [
  'fatal',
  'error',
  'warn',
  'info',
  'debug',
  'trace',
  'silent',
] as const;

export class EnvironmentVariables {
  @IsIn(NODE_ENVS)
  NODE_ENV: (typeof NODE_ENVS)[number] = 'development';

  @Type(() => Number)
  @IsInt()
  PORT = 3000;

  @IsIn(LOG_LEVELS)
  LOG_LEVEL: (typeof LOG_LEVELS)[number] = 'info';

  @IsString()
  CORS_ORIGIN = 'http://localhost:5173';

  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @IsString()
  REDIS_HOST = 'localhost';

  @Type(() => Number)
  @IsInt()
  REDIS_PORT = 6379;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  REDIS_DB = 0;

  @IsOptional()
  @IsString()
  REDIS_PASSWORD?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  CATALOG_CACHE_TTL_SECONDS = 60;

  @IsString()
  @MinLength(16)
  JWT_ACCESS_SECRET: string;

  @IsString()
  JWT_ACCESS_TTL = '15m';

  @IsString()
  @MinLength(16)
  JWT_REFRESH_SECRET: string;

  @IsString()
  JWT_REFRESH_TTL = '7d';

  @Type(() => Boolean)
  @IsBoolean()
  COOKIE_SECURE = false;

  @Type(() => Number)
  @IsInt()
  @Min(4)
  @Max(15)
  BCRYPT_SALT_ROUNDS = 10;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  THROTTLE_AUTH_TTL_SECONDS = 60;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  THROTTLE_AUTH_LIMIT = 5;

  @IsString()
  UPLOAD_DIR = 'uploads';

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  UPLOAD_MAX_SIZE_MB = 5;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1)
  MOCK_PAYMENT_FAILURE_RATE = 0;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  MOCK_PAYMENT_DELAY_MS = 1000;

  @IsOptional()
  @IsString()
  SEED_ADMIN_EMAIL?: string;

  @IsOptional()
  @IsString()
  SEED_ADMIN_PASSWORD?: string;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const normalized = { ...config };
  if (typeof normalized.COOKIE_SECURE === 'string') {
    normalized.COOKIE_SECURE = ['true', '1'].includes(
      normalized.COOKIE_SECURE.toLowerCase(),
    );
  }

  const env = plainToInstance(EnvironmentVariables, normalized, {
    exposeDefaultValues: true,
  });
  const errors = validateSync(env, { skipMissingProperties: false }).map(
    (e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`,
  );
  if (!errors.length && env.NODE_ENV === 'production') {
    errors.push(...productionErrors(env));
    if (!env.COOKIE_SECURE) {
      new Logger('Config').warn(
        'COOKIE_SECURE=false in production: set it to true when the site is served over HTTPS',
      );
    }
  }
  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n${errors.join('\n')}`);
  }
  return env;
}

const PLACEHOLDER_SECRET = /change-?me/i;

function productionErrors(env: EnvironmentVariables): string[] {
  const errors: string[] = [];
  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'] as const) {
    if (PLACEHOLDER_SECRET.test(env[key])) {
      errors.push(
        `${key}: placeholder value is not allowed in production, generate one with "openssl rand -hex 32"`,
      );
    }
  }
  if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
    errors.push('JWT_REFRESH_SECRET: must differ from JWT_ACCESS_SECRET');
  }
  return errors;
}

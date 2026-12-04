import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertTestDatabase, E2E_DATABASE_URL } from './e2e-env.js';

assertTestDatabase(E2E_DATABASE_URL);

Object.assign(process.env, {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE_URL: E2E_DATABASE_URL,
  REDIS_HOST: process.env.REDIS_HOST ?? 'localhost',
  REDIS_DB: '1',
  JWT_ACCESS_SECRET: 'e2e-access-secret-0123456789',
  JWT_REFRESH_SECRET: 'e2e-refresh-secret-0123456789',
  THROTTLE_AUTH_LIMIT: '1000',
  THROTTLE_ACCOUNT_LIMIT: '1000',
  MOCK_PAYMENT_DELAY_MS: '0',
  MOCK_PAYMENT_FAILURE_RATE: '0',
  STORAGE_DRIVER: 'local',
  S3_PUBLIC_URL: '',
  UPLOAD_DIR: mkdtempSync(join(tmpdir(), 'marketplace-e2e-')),
});

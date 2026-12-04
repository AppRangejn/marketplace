import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';
import { parse } from 'dotenv';

const rootEnvFile = new URL('../.env', import.meta.url);
const rootEnv = existsSync(rootEnvFile) ? parse(readFileSync(rootEnvFile)) : {};

const setDefault = (key: string, value: string | undefined) => {
  if (!process.env[key] && value) process.env[key] = value;
};

setDefault('E2E_ADMIN_EMAIL', rootEnv.SEED_ADMIN_EMAIL?.trim().toLowerCase());
setDefault('E2E_ADMIN_PASSWORD', rootEnv.SEED_ADMIN_PASSWORD);
const port = process.env.FRONTEND_PORT || rootEnv.FRONTEND_PORT || '8080';
setDefault('E2E_BASE_URL', `http://localhost:${port}`);

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL,
    locale: 'uk-UA',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

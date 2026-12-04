import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

function readEnvFile(file: URL): Record<string, string> {
  if (!existsSync(file)) return {};
  const vars: Record<string, string> = {};
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim();
    vars[key] = value.replace(/^(['"])(.*)\1$/, '$2');
  }
  return vars;
}

const rootEnv = readEnvFile(new URL('../.env', import.meta.url));

const setDefault = (key: string, value: string | undefined) => {
  if (!process.env[key] && value) process.env[key] = value;
};

const seedPassword = rootEnv.SEED_ADMIN_PASSWORD;
setDefault('E2E_ADMIN_EMAIL', rootEnv.SEED_ADMIN_EMAIL);
setDefault(
  'E2E_ADMIN_PASSWORD',
  seedPassword?.startsWith('change-me') ? undefined : seedPassword,
);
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

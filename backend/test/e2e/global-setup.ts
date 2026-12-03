import { execSync } from 'node:child_process';
import { assertTestDatabase, E2E_DATABASE_URL } from './e2e-env.js';

export default function setup(): void {
  assertTestDatabase(E2E_DATABASE_URL);
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
  });
}

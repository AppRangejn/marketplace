export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  'postgresql://marketplace:marketplace@localhost:5432/marketplace_test?schema=public';

export function assertTestDatabase(url: string): void {
  const dbName = new URL(url).pathname.slice(1);
  if (!dbName.includes('test')) {
    throw new Error(
      `Refusing to run e2e tests against "${dbName}" — database name must contain "test"`,
    );
  }
}

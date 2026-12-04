import { HttpStatus } from '@nestjs/common';
import { LoginAttemptsService } from './login-attempts.service.js';

function fakeRedis() {
  const data = new Map<string, number>();
  return {
    data,
    get: vi.fn(async (k: string) => (data.has(k) ? String(data.get(k)) : null)),
    eval: vi.fn(async (_s: string, _n: number, k: string) => {
      data.set(k, (data.get(k) ?? 0) + 1);
      return data.get(k);
    }),
    del: vi.fn(async (k: string) => data.delete(k)),
  };
}

const downRedis = () => {
  const fail = () => Promise.reject(new Error('ECONNREFUSED'));
  return { get: vi.fn(fail), eval: vi.fn(fail), del: vi.fn(fail) };
};

const config = { get: () => ({ accountLimit: 3 }) };
const EMAIL = 'Victim@Example.com';

async function fail(service: LoginAttemptsService, ip: string, times: number) {
  for (let i = 0; i < times; i++) await service.recordFailure(EMAIL, ip);
}

describe('LoginAttemptsService', () => {
  it('blocks an IP after too many failed logins for the account', async () => {
    const service = new LoginAttemptsService(
      fakeRedis() as never,
      config as never,
    );
    await fail(service, '1.1.1.1', 3);
    await expect(
      service.assertAllowed('victim@example.com', '1.1.1.1'),
    ).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });
  });

  it('does not let one attacker lock the owner out from another IP', async () => {
    const service = new LoginAttemptsService(
      fakeRedis() as never,
      config as never,
    );
    await fail(service, '6.6.6.6', 3);
    await expect(
      service.assertAllowed(EMAIL, '2.2.2.2'),
    ).resolves.toBeUndefined();
  });

  it('caps distributed guessing across many IPs', async () => {
    const service = new LoginAttemptsService(
      fakeRedis() as never,
      config as never,
    );
    for (let i = 0; i < 15; i++) await fail(service, `10.0.0.${i}`, 1);
    await expect(service.assertAllowed(EMAIL, '2.2.2.2')).rejects.toMatchObject(
      { status: HttpStatus.TOO_MANY_REQUESTS },
    );
  });

  it('only counts failures and resets the IP counter after a successful login', async () => {
    const redis = fakeRedis();
    const service = new LoginAttemptsService(redis as never, config as never);
    await fail(service, '1.1.1.1', 2);
    await service.recordSuccess(EMAIL, '1.1.1.1');
    await fail(service, '1.1.1.1', 2);
    await expect(
      service.assertAllowed(EMAIL, '1.1.1.1'),
    ).resolves.toBeUndefined();
    expect([...redis.data.keys()].join()).not.toContain('example.com');
  });

  it('keeps limiting in memory while Redis is down', async () => {
    const service = new LoginAttemptsService(
      downRedis() as never,
      config as never,
    );
    await fail(service, '1.1.1.1', 3);
    await expect(service.assertAllowed(EMAIL, '1.1.1.1')).rejects.toMatchObject(
      { status: HttpStatus.TOO_MANY_REQUESTS },
    );
  });
});

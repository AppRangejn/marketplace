import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { Role } from '../../generated/prisma/client.js';
import { AuthService } from './auth.service.js';
import { RefreshRaceException } from './exceptions/refresh-race.exception.js';

const config = {
  get: (key: string) =>
    ({
      bcryptSaltRounds: 4,
      jwt: {
        accessSecret: 'access-secret-for-tests',
        accessTtlMs: 900_000,
        refreshSecret: 'refresh-secret-for-tests',
        refreshTtlMs: 86_400_000,
      },
    })[key],
};

async function setup() {
  const user = {
    id: 'u1',
    email: 'john@example.com',
    name: null,
    role: Role.CUSTOMER,
    passwordHash: await bcrypt.hash('Secret123', 4),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const tokens = new Map<
    string,
    {
      id: string;
      userId: string;
      tokenHash: string;
      expiresAt: Date;
      revokedAt: Date | null;
    }
  >();
  const users = {
    findByEmail: vi.fn(async (email: string) =>
      email === user.email ? user : null,
    ),
    findById: vi.fn(async () => user),
    create: vi.fn(async () => user),
  };
  const refreshTokens = {
    create: vi.fn(
      async (data: {
        id: string;
        userId: string;
        tokenHash: string;
        expiresAt: Date;
      }) => {
        tokens.set(data.id, { ...data, revokedAt: null });
      },
    ),
    findById: vi.fn(async (id: string) => tokens.get(id) ?? null),
    revokeIfActive: vi.fn(async (id: string) => {
      const t = tokens.get(id);
      if (!t || t.revokedAt) return false;
      t.revokedAt = new Date();
      return true;
    }),
    revokeAllForUser: vi.fn(async () => {
      tokens.forEach((t) => (t.revokedAt ??= new Date()));
    }),
  };
  const loginAttempts = {
    assertAllowed: vi.fn().mockResolvedValue(undefined),
    recordFailure: vi.fn().mockResolvedValue(undefined),
    recordSuccess: vi.fn().mockResolvedValue(undefined),
  };
  const service = new AuthService(
    users as never,
    refreshTokens as never,
    new JwtService(),
    config as never,
    loginAttempts as never,
  );
  return { service, users, refreshTokens, tokens, loginAttempts };
}

describe('AuthService', () => {
  it('rejects registration with an existing email', async () => {
    const { service } = await setup();
    await expect(
      service.register({ email: 'john@example.com', password: 'Secret123' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in with valid credentials and never exposes the password hash', async () => {
    const { service } = await setup();
    const result = await service.login({
      email: 'john@example.com',
      password: 'Secret123',
    });
    expect(result.accessToken).toBeTruthy();
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it.each([
    ['wrong password', 'john@example.com', 'Wrong1234'],
    ['unknown email', 'nobody@example.com', 'Secret123'],
  ])(
    'rejects login: %s (same error for both)',
    async (_case, email, password) => {
      const { service } = await setup();
      await expect(service.login({ email, password })).rejects.toThrow(
        'Invalid email or password',
      );
    },
  );

  it('rotates refresh tokens: the old one stops working', async () => {
    const { service } = await setup();
    const first = await service.login({
      email: 'john@example.com',
      password: 'Secret123',
    });
    const second = await service.refresh(first.refreshToken);

    expect(second.refreshToken).not.toBe(first.refreshToken);
    await expect(service.refresh(first.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('revokes all sessions when a used refresh token is replayed', async () => {
    const { service, refreshTokens, tokens } = await setup();
    const first = await service.login({
      email: 'john@example.com',
      password: 'Secret123',
    });
    const second = await service.refresh(first.refreshToken);
    tokens.forEach((t) => {
      if (t.revokedAt) t.revokedAt = new Date(Date.now() - 60_000);
    });

    await expect(service.refresh(first.refreshToken)).rejects.toThrow();
    expect(refreshTokens.revokeAllForUser).toHaveBeenCalledWith('u1');
    await expect(service.refresh(second.refreshToken)).rejects.toThrow();
  });

  it('does not revoke sessions when a parallel tab replays a just-rotated token', async () => {
    const { service, refreshTokens } = await setup();
    const first = await service.login({
      email: 'john@example.com',
      password: 'Secret123',
    });
    const second = await service.refresh(first.refreshToken);

    await expect(service.refresh(first.refreshToken)).rejects.toBeInstanceOf(
      RefreshRaceException,
    );
    expect(refreshTokens.revokeAllForUser).not.toHaveBeenCalled();
    await expect(service.refresh(second.refreshToken)).resolves.toBeTruthy();
  });

  it('two tabs refreshing at the same instant: the loser gets the retryable race error', async () => {
    const { service, refreshTokens } = await setup();
    const first = await service.login({
      email: 'john@example.com',
      password: 'Secret123',
    });
    // both requests read the record before either revokes it
    const [a, b] = await Promise.allSettled([
      service.refresh(first.refreshToken),
      service.refresh(first.refreshToken),
    ]);

    expect([a.status, b.status].sort()).toEqual(['fulfilled', 'rejected']);
    const loser = (a.status === 'rejected' ? a : b) as PromiseRejectedResult;
    expect(loser.reason).toBeInstanceOf(RefreshRaceException);
    expect(refreshTokens.revokeAllForUser).not.toHaveBeenCalled();
  });

  it('rejects a tampered refresh token', async () => {
    const { service } = await setup();
    await expect(service.refresh('not-a-jwt')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.refresh(undefined)).rejects.toThrow(
      'Refresh token is missing',
    );
  });
});

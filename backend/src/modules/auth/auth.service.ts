import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { User } from '../../generated/prisma/client.js';
import { AppConfigService } from '../../config/app-config.service.js';
import type {
  JwtAccessPayload,
  JwtRefreshPayload,
} from '../../common/types/auth-user.type.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { REFRESH_REUSE_GRACE_MS } from './constants/auth.constants.js';
import { RefreshRaceException } from './exceptions/refresh-race.exception.js';
import { RefreshTokensRepository } from './refresh-tokens.repository.js';
import { LoginAttemptsService } from './login-attempts.service.js';

export interface IssuedTokens {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: UserResponseDto;
}

const INVALID_CREDENTIALS = 'Invalid email or password';
const INVALID_REFRESH = 'Invalid or expired refresh token';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  private readonly dummyHash: string;

  constructor(
    private readonly users: UsersService,
    private readonly refreshTokens: RefreshTokensRepository,
    private readonly jwt: JwtService,
    private readonly config: AppConfigService,
    private readonly loginAttempts: LoginAttemptsService,
  ) {
    this.dummyHash = bcrypt.hashSync(
      'dummy-password',
      config.get('bcryptSaltRounds'),
    );
  }

  async register(dto: RegisterDto): Promise<IssuedTokens> {
    if (await this.users.findByEmail(dto.email)) {
      throw new ConflictException('User with this email already exists');
    }
    const passwordHash = await bcrypt.hash(
      dto.password,
      this.config.get('bcryptSaltRounds'),
    );
    const user = await this.users.create({
      email: dto.email,
      name: dto.name,
      passwordHash,
    });

    this.logger.log(
      { event: 'user.registered', userId: user.id },
      'User registered',
    );
    return this.issueTokens(user);
  }

  async login(dto: LoginDto, ip = 'unknown'): Promise<IssuedTokens> {
    await this.loginAttempts.assertAllowed(dto.email, ip);
    const user = await this.users.findByEmail(dto.email);
    const valid = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? this.dummyHash,
    );
    if (!user || !valid) {
      this.logger.warn(
        { event: 'auth.login_failed', email: maskEmail(dto.email) },
        'Failed login attempt',
      );
      await this.loginAttempts.recordFailure(dto.email, ip);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    await this.loginAttempts.recordSuccess(dto.email, ip);
    this.logger.log({ event: 'auth.login', userId: user.id }, 'User logged in');
    return this.issueTokens(user);
  }

  async refresh(rawToken: string | undefined): Promise<IssuedTokens> {
    const payload = await this.verifyRefreshToken(rawToken);
    const record = await this.refreshTokens.findById(payload.jti);

    if (
      !record ||
      record.userId !== payload.sub ||
      !hashMatches(rawToken!, record.tokenHash)
    ) {
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    if (record.revokedAt) {
      if (Date.now() - record.revokedAt.getTime() < REFRESH_REUSE_GRACE_MS) {
        throw new RefreshRaceException();
      }
      await this.refreshTokens.revokeAllForUser(record.userId);
      this.logger.warn(
        { event: 'auth.refresh_reuse', userId: record.userId },
        'Refresh token reuse detected — all sessions revoked',
      );
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    if (record.expiresAt < new Date()) {
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    if (!(await this.refreshTokens.revokeIfActive(record.id))) {
      // a parallel refresh (another tab) revoked it between our read and update
      const revokedAt = (await this.refreshTokens.findById(record.id))
        ?.revokedAt;
      if (
        revokedAt &&
        Date.now() - revokedAt.getTime() < REFRESH_REUSE_GRACE_MS
      ) {
        throw new RefreshRaceException();
      }
      throw new UnauthorizedException(INVALID_REFRESH);
    }

    const user = await this.users.findById(record.userId);
    if (!user) throw new UnauthorizedException(INVALID_REFRESH);
    return this.issueTokens(user);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const payload = await this.verifyRefreshToken(rawToken).catch(() => null);
    if (payload) await this.refreshTokens.revokeIfActive(payload.jti);
  }

  private async issueTokens(user: User): Promise<IssuedTokens> {
    const { accessSecret, accessTtlMs, refreshSecret, refreshTtlMs } =
      this.config.get('jwt');

    const accessPayload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const accessToken = await this.jwt.signAsync(accessPayload, {
      secret: accessSecret,
      expiresIn: Math.floor(accessTtlMs / 1000),
    });

    const jti = randomUUID();
    const refreshPayload: JwtRefreshPayload = { sub: user.id, jti };
    const refreshToken = await this.jwt.signAsync(refreshPayload, {
      secret: refreshSecret,
      expiresIn: Math.floor(refreshTtlMs / 1000),
    });
    const refreshExpiresAt = new Date(Date.now() + refreshTtlMs);
    await this.refreshTokens.create({
      id: jti,
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: refreshExpiresAt,
    });

    return {
      accessToken,
      expiresIn: Math.floor(accessTtlMs / 1000),
      refreshToken,
      refreshExpiresAt,
      user: UserResponseDto.from(user),
    };
  }

  private async verifyRefreshToken(
    rawToken: string | undefined,
  ): Promise<JwtRefreshPayload> {
    if (!rawToken) throw new UnauthorizedException('Refresh token is missing');
    try {
      return await this.jwt.verifyAsync<JwtRefreshPayload>(rawToken, {
        secret: this.config.get('jwt').refreshSecret,
      });
    } catch {
      throw new UnauthorizedException(INVALID_REFRESH);
    }
  }
}

function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  return `${local.slice(0, 2)}***@${domain}`;
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function hashMatches(rawToken: string, storedHash: string): boolean {
  const a = Buffer.from(sha256(rawToken), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

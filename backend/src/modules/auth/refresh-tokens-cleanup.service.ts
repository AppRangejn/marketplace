import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import {
  REFRESH_TOKENS_CLEANUP_EVERY_MS,
  REVOKED_REFRESH_TOKEN_RETENTION_MS,
} from './constants/auth.constants.js';
import { RefreshTokensRepository } from './refresh-tokens.repository.js';

@Injectable()
export class RefreshTokensCleanupService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(RefreshTokensCleanupService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly refreshTokens: RefreshTokensRepository) {}

  onApplicationBootstrap(): void {
    this.timer = setInterval(
      () => void this.cleanup(),
      REFRESH_TOKENS_CLEANUP_EVERY_MS,
    );
    this.timer.unref();
    void this.cleanup();
  }

  onApplicationShutdown(): void {
    clearInterval(this.timer);
  }

  async cleanup(): Promise<number> {
    try {
      const removed = await this.refreshTokens.deleteStale(
        new Date(Date.now() - REVOKED_REFRESH_TOKEN_RETENTION_MS),
      );
      if (removed) {
        this.logger.log(
          { event: 'auth.refresh_tokens_cleaned', removed },
          'Stale refresh tokens removed',
        );
      }
      return removed;
    } catch (err) {
      this.logger.warn(
        `Refresh tokens cleanup failed: ${(err as Error).message}`,
      );
      return 0;
    }
  }
}

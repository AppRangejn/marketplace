import { UnauthorizedException } from '@nestjs/common';

export class RefreshRaceException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Refresh token was just rotated by a parallel request',
      details: { reason: 'refresh_race' },
    });
  }
}

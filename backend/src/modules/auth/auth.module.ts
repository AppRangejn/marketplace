import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RefreshTokensCleanupService } from './refresh-tokens-cleanup.service.js';
import { RefreshTokensRepository } from './refresh-tokens.repository.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { LoginAttemptsService } from './login-attempts.service.js';

@Module({
  imports: [UsersModule, PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    RefreshTokensRepository,
    RefreshTokensCleanupService,
    LoginAttemptsService,
    JwtStrategy,
  ],
})
export class AuthModule {}

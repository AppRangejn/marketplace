import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfigService } from '../../../config/app-config.service.js';
import type {
  AuthUser,
  JwtAccessPayload,
} from '../../../common/types/auth-user.type.js';
import { JWT_STRATEGY } from '../constants/auth.constants.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, JWT_STRATEGY) {
  constructor(config: AppConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('jwt').accessSecret,
    });
  }

  validate(payload: JwtAccessPayload): AuthUser {
    return { id: payload.sub, email: payload.email, role: payload.role };
  }
}

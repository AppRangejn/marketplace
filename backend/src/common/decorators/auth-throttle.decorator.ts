import { SetMetadata } from '@nestjs/common';
import { AUTH_THROTTLE_KEY } from '../constants/index.js';

export const AuthThrottle = () => SetMetadata(AUTH_THROTTLE_KEY, true);

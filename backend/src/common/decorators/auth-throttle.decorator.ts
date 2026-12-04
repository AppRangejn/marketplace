import { SetMetadata } from '@nestjs/common';
import { ACCOUNT_THROTTLE_KEY, AUTH_THROTTLE_KEY } from '../constants/index.js';

export const AuthThrottle = () => SetMetadata(AUTH_THROTTLE_KEY, true);

export const AccountThrottle = () => SetMetadata(ACCOUNT_THROTTLE_KEY, true);

import { env } from './env';

export const APP_CONFIG = {
  name: 'Mini Market',
  supportPhone: env.supportPhone,
  supportEmail: env.supportEmail,
  locale: 'uk-UA',
  currency: 'UAH',
} as const;

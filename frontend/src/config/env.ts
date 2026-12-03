export const env = {
  apiUrl: import.meta.env.VITE_API_URL || '/api',
  supportPhone: import.meta.env.VITE_SUPPORT_PHONE?.trim() || '',
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL?.trim() || '',
  isDev: import.meta.env.DEV,
} as const;

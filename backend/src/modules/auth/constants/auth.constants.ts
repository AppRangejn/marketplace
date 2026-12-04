export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/;

export const JWT_STRATEGY = 'jwt';

export const REFRESH_REUSE_GRACE_MS = 10_000;
export const REFRESH_TOKENS_CLEANUP_EVERY_MS = 6 * 60 * 60 * 1000;
export const REVOKED_REFRESH_TOKEN_RETENTION_MS = 24 * 60 * 60 * 1000;

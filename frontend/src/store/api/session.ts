import { env } from '../../config/env';
import type { AuthResponse } from '../../types';

let refreshInFlight: Promise<AuthResponse | null> | null = null;

export function refreshAccessToken(): Promise<AuthResponse | null> {
  refreshInFlight ??= fetch(`${env.apiUrl}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  })
    .then((res) => (res.ok ? (res.json() as Promise<AuthResponse>) : null))
    .catch(() => null)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

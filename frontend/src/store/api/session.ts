import { env } from '../../config/env';
import type { AuthResponse } from '../../types';

const REFRESH_LOCK = 'marketplace-auth-refresh';
const REFRESH_RACE = 'refresh_race';

let refreshInFlight: Promise<AuthResponse | null> | null = null;

async function requestRefresh(
  retryOnRace = true,
): Promise<AuthResponse | null> {
  const res = await fetch(`${env.apiUrl}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });
  if (res.ok) return (await res.json()) as AuthResponse;

  const body = (await res.json().catch(() => null)) as {
    details?: { reason?: string };
  } | null;
  if (retryOnRace && body?.details?.reason === REFRESH_RACE) {
    return requestRefresh(false);
  }
  return null;
}

function withCrossTabLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator === 'undefined' || !navigator.locks) return task();
  return navigator.locks.request(REFRESH_LOCK, task);
}

export function refreshAccessToken(): Promise<AuthResponse | null> {
  refreshInFlight ??= withCrossTabLock(() => requestRefresh())
    .catch(() => null)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

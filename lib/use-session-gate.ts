'use client';

/**
 * Returns true once the auth session has been restored from the refresh cookie.
 * All authenticated React Query hooks should gate on this to avoid firing
 * unauthenticated requests on page load before the token is available.
 *
 * In mock mode this is immediately true (no refresh needed).
 * In real mode this becomes true after WorkspaceShell completes the
 * POST /api/auth/refresh → GET /api/auth/me sequence.
 */

import { useSessionReady } from '@/lib/auth-store';

export { useSessionReady } from '@/lib/auth-store';

export function useSessionGate(): boolean {
  const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';
  const ready = useSessionReady();
  return isMock || ready;
}

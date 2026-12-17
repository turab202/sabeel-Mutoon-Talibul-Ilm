import { authStore } from '@/lib/auth-store';

export class ApiClientError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface ApiFetchOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  retry?: boolean;
}

// Single-flight refresh: concurrent 401s share one POST /api/auth/refresh call.
let refreshInFlight: Promise<string | null> | null = null;

function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'include', // required so the httpOnly refresh_token cookie is sent
        });
        if (!res.ok) return null;
        const data = await res.json();
        return typeof data?.accessToken === 'string' ? data.accessToken : null;
      } catch {
        return null;
      }
    })();
    void refreshInFlight.finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

// /api/auth/me has no fullName claim — keep the cached name when present.
async function rehydrateUser(accessToken: string): Promise<void> {
  try {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return;
    const me = await res.json();
    authStore.setUser({
      id: me.id,
      email: me.email,
      role: me.role,
      fullName: authStore.getUser()?.fullName ?? me.email,
    });
  } catch {
    // Best-effort rehydration; the retried request still carries the fresh token.
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options?: ApiFetchOptions,
): Promise<T> {
  const method = options?.method ?? 'GET';

  const buildHeaders = (bearer: string | null): Record<string, string> => {
    const headers: Record<string, string> = { ...(options?.headers ?? {}) };
    if (options?.body !== undefined) {
      headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
    }
    if (!options?.skipAuth && bearer) {
      headers.Authorization = `Bearer ${bearer}`;
    }
    return headers;
  };

  const body = options?.body !== undefined ? JSON.stringify(options.body) : undefined;

  let res = await fetch(path, {
    method,
    headers: buildHeaders(authStore.getToken()),
    body,
    credentials: 'include', // needed for httpOnly refresh_token cookie on login/logout/refresh
  });

  if (
    res.status === 401 &&
    options?.retry !== false &&
    !path.startsWith('/api/auth/login')
  ) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      authStore.setToken(refreshed);
      await rehydrateUser(refreshed);
      res = await fetch(path, {
        method,
        headers: buildHeaders(refreshed),
        body,
        credentials: 'include',
      });
    } else {
      authStore.clearAll();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
      throw new ApiClientError(401, 'Session expired');
    }
  }

  if (!res.ok) {
    let payload: { error?: string } | null = null;
    try {
      payload = (await res.json()) as { error?: string };
    } catch {
      payload = null;
    }
    throw new ApiClientError(res.status, payload?.error ?? `Request failed (${res.status})`);
  }

  return (await res.json()) as T;
}

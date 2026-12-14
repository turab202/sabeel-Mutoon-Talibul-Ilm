import { useSyncExternalStore } from 'react';

export type AuthUser = {
  id: string;
  email: string;
  role: 'student' | 'teacher' | 'admin';
  fullName: string;
};

// Access token and user live in module scope only — never localStorage/sessionStorage.
// The refresh-token cookie (httpOnly, /api/auth) is the sole cross-reload credential.
let token: string | null = null;
let user: AuthUser | null = null;

const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function setToken(nextToken: string): void {
  token = nextToken;
  notify();
}

export function getToken(): string | null {
  return token;
}

export function clearToken(): void {
  token = null;
  notify();
}

export function setUser(nextUser: AuthUser): void {
  user = nextUser;
  notify();
}

export function getUser(): AuthUser | null {
  return user;
}

export function clearAll(): void {
  token = null;
  user = null;
  notify();
}

export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export const authStore = {
  setToken,
  getToken,
  clearToken,
  setUser,
  getUser,
  clearAll,
  subscribe,
};

export function useAuthUser(): AuthUser | null {
  // Server snapshot keeps prerendered workspace shells valid; client hydration
  // re-renders with the in-memory user once mounted.
  return useSyncExternalStore(subscribe, () => getUser(), () => null);
}

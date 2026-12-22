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
// sessionReady: true once the initial refresh-cookie check completes (or in mock mode).
// Page hooks must not fire authenticated requests until this is true.
let sessionReady: boolean = false;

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
  sessionReady = false;
  notify();
}

export function markSessionReady(): void {
  sessionReady = true;
  notify();
}

export function isSessionReady(): boolean {
  return sessionReady;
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
  markSessionReady,
  isSessionReady,
};

export function useAuthUser(): AuthUser | null {
  return useSyncExternalStore(subscribe, () => getUser(), () => null);
}

/** Returns true once the refresh-cookie check has completed (token is valid or absent). */
export function useSessionReady(): boolean {
  return useSyncExternalStore(subscribe, () => isSessionReady(), () => false);
}

/**
 * Simple in-memory sliding-window rate limiter.
 * Suitable for serverless edge/Node environments where each instance is isolated.
 * For multi-instance deployments, replace the store with a Redis-backed solution.
 */

interface Window {
  count: number;
  resetAt: number;
}

const store = new Map<string, Window>();

/**
 * Returns true if the request should be blocked.
 * @param key      Unique identifier (e.g. IP address or email hash)
 * @param limit    Max requests allowed within the window
 * @param windowMs Window duration in milliseconds
 */
export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }

  entry.count += 1;
  if (entry.count > limit) return true;
  return false;
}

/** Extract the best available IP from a Next.js Request. */
export function getClientIp(request: Request): string {
  const headers = request.headers;
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    headers.get('x-real-ip') ??
    'unknown'
  );
}

/**
 * Imran Studio - In-memory rate limiting for auth endpoints.
 *
 * Tracks request counts per key (e.g. IP + endpoint) within a sliding window.
 * Suitable for a single-server deployment; replace with Redis for multi-node.
 */

interface WindowEntry {
  count: number;
  resetAt: number;
}

const windows = new Map<string, WindowEntry>();

const DEFAULT_WINDOW_MS = 60 * 1000;
const DEFAULT_MAX_REQUESTS = 10;

/** Check and record a request. Returns { allowed, remaining, resetAt }. */
export function rateLimit({
  key,
  windowMs = DEFAULT_WINDOW_MS,
  maxRequests = DEFAULT_MAX_REQUESTS,
}: {
  key: string;
  windowMs?: number;
  maxRequests?: number;
}): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const entry = windows.get(key);

  if (!entry || now >= entry.resetAt) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, resetAt: now + windowMs };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count += 1;
  return { allowed: true, remaining: maxRequests - entry.count, resetAt: entry.resetAt };
}

/** Reset the rate-limit window for a key (e.g. after a successful login). */
export function resetRateLimit(key: string): void {
  windows.delete(key);
}

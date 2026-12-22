import { rateLimit } from 'express-rate-limit';

const WINDOW_MS = 15 * 60 * 1000;

function limiter(limit, message, extra = {}) {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { message } },
    ...extra,
  });
}

/** General limit for every /api route. */
export function createApiLimiter(limit) {
  return limiter(limit, 'Too many requests. Please slow down and try again shortly.');
}

/**
 * Stricter limit for login and registration to slow down password guessing.
 * With skipSuccessfulRequests only failed attempts count, so a real user who signs in
 * correctly is never locked out by their own successful logins.
 */
export function createAuthLimiter(limit, { skipSuccessfulRequests = false } = {}) {
  return limiter(limit, 'Too many authentication attempts. Please try again later.', { skipSuccessfulRequests });
}

import { Router } from 'express';
import { env } from '../../config/env.js';
import { login, me, register } from './auth.controller.js';
import { createAuthLimiter } from '../../middleware/rateLimiters.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/register', createAuthLimiter(env.RATE_LIMIT_AUTH_MAX), register);
// Only failed logins count towards the limit, so a successful sign-in never locks a user out.
router.post('/login', createAuthLimiter(env.RATE_LIMIT_AUTH_MAX, { skipSuccessfulRequests: true }), login);
router.get('/me', requireAuth, me);

export default router;

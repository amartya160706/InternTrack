import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { login, me, register } from './auth.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { message: 'Too many authentication attempts. Please try again later.' } },
});

router.post('/register', authRateLimit, register);
router.post('/login', authRateLimit, login);
router.get('/me', requireAuth, me);

export default router;

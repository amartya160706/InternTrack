import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../modules/users/user.model.js';

export async function requireAuth(req, res, next) {
  const authorization = req.get('authorization');
  const match = typeof authorization === 'string' && authorization.match(/^Bearer ([^\s]+)$/i);
  if (!match) {
    return res.status(401).json({ error: { message: 'A valid Bearer token is required.' } });
  }

  let payload;
  try {
    payload = jwt.verify(match[1], env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof payload !== 'object' || typeof payload.sub !== 'string' || !/^[a-f\d]{24}$/i.test(payload.sub)) {
      return res.status(401).json({ error: { message: 'A valid Bearer token is required.' } });
    }
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError || error instanceof jwt.NotBeforeError) {
      return res.status(401).json({ error: { message: 'A valid Bearer token is required.' } });
    }
    return next(error);
  }

  try {
    const existingUser = await User.exists({ _id: payload.sub });
    if (!existingUser) {
      return res.status(401).json({ error: { message: 'A valid Bearer token is required.' } });
    }
    req.auth = { userId: payload.sub };
    req.user = { id: payload.sub };
    return next();
  } catch (error) {
    return next(error);
  }
}

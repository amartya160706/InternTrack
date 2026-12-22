import { getAuthenticatedUser, loginUser, registerUser } from './auth.service.js';
import { loginSchema, registerSchema } from './auth.schemas.js';

export async function register(req, res, next) {
  try {
    const input = registerSchema.parse(req.body);
    const result = await registerUser(input);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const input = loginSchema.parse(req.body);
    const result = await loginUser(input);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function me(req, res, next) {
  try {
    const user = await getAuthenticatedUser(req.auth.userId);
    return res.status(200).json({ user });
  } catch (error) {
    return next(error);
  }
}

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import User from '../users/user.model.js';

const BCRYPT_WORK_FACTOR = 12;
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';

function toSafeUser(user) {
  return {
    id: String(user._id ?? user.id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function createToken(user) {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(user._id ?? user.id),
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_WORK_FACTOR);
  const user = await User.create({ name: name.trim(), email: email.trim().toLowerCase(), passwordHash });
  return { user: toSafeUser(user), token: createToken(user) };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    const error = new Error(INVALID_CREDENTIALS_MESSAGE);
    error.statusCode = 401;
    throw error;
  }
  return { user: toSafeUser(user), token: createToken(user) };
}

export async function getAuthenticatedUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error('Authentication is no longer valid.');
    error.statusCode = 401;
    throw error;
  }
  return toSafeUser(user);
}

export { INVALID_CREDENTIALS_MESSAGE };

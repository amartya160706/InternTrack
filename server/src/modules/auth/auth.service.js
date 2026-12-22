import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { HttpError } from '../../utils/httpError.js';
import User from '../users/user.model.js';

const BCRYPT_WORK_FACTOR = 12;
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';
// A valid bcrypt hash of a random string. Comparing against it when the email is unknown makes
// "no such account" take as long as "wrong password", so response time does not reveal which emails exist.
const DUMMY_PASSWORD_HASH = '$2a$12$YOPvoVRnHi3U8K41F/FxZe7EprUqe38lxpIU9tt73dddfISvn1HXO';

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
  try {
    const user = await User.create({ name: name.trim(), email: email.trim().toLowerCase(), passwordHash });
    return { user: toSafeUser(user), token: createToken(user) };
  } catch (error) {
    // The only unique index on users is the email, so a duplicate-key error means the email is taken.
    if (error?.code === 11000) throw new HttpError(409, 'An account with this email already exists.');
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !passwordMatches) throw new HttpError(401, INVALID_CREDENTIALS_MESSAGE);
  return { user: toSafeUser(user), token: createToken(user) };
}

export async function getAuthenticatedUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(401, 'Authentication is no longer valid.');
  return toSafeUser(user);
}

export { INVALID_CREDENTIALS_MESSAGE };

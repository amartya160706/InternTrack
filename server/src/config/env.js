import dotenv from 'dotenv';
import { parseEnv } from './envSchema.js';

// Tests must never pick up a developer's real .env (it points at the real database).
if (process.env.NODE_ENV !== 'test') dotenv.config();

function loadEnv() {
  try {
    return parseEnv(process.env);
  } catch (error) {
    console.error('Invalid environment configuration:', error.fieldErrors ?? error.message);
    process.exit(1);
  }
}

export const env = loadEnv();

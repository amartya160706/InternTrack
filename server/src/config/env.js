import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/interntrack'),
  JWT_SECRET: z.string()
    .min(32, 'JWT_SECRET must contain at least 32 characters.')
    .refine((secret) => Array.from(new Set(secret)).length >= 16, {
      message: 'JWT_SECRET must have sufficient character diversity.',
    })
    .refine((secret) => !/^(replace_with|generate_)/i.test(secret), {
      message: 'JWT_SECRET must be a generated secret, not the example placeholder.',
    }),
  JWT_EXPIRES_IN: z.string().default('1d'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

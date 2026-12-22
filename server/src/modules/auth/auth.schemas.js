import { z } from 'zod';

const normalizedEmail = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(80, 'Name must be 80 characters or fewer.'),
  email: normalizedEmail,
  password: z.string()
    .min(10, 'Password must be at least 10 characters long.')
    .max(72, 'Password must be 72 characters or fewer.')
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must not exceed 72 UTF-8 bytes.'),
}).strict();

export const loginSchema = z.object({
  email: normalizedEmail,
  password: z.string().min(1, 'Password is required.'),
}).strict();

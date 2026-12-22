import { z } from 'zod';

const splitList = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);

function isHttpOrigin(value) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  // One or more browser origins allowed to call the API, separated by commas.
  CLIENT_ORIGIN: z.string()
    .default('http://localhost:5173')
    .refine(
      (value) => splitList(value).length > 0 && splitList(value).every(isHttpOrigin),
      'CLIENT_ORIGIN must be one or more comma-separated http(s) URLs.',
    )
    .transform((value) => [...new Set(splitList(value).map((origin) => new URL(origin).origin))]),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/interntrack'),
  JWT_SECRET: z.string()
    .min(32, 'JWT_SECRET must contain at least 32 characters.')
    .refine((secret) => new Set(secret).size >= 16, {
      message: 'JWT_SECRET must have sufficient character diversity.',
    })
    .refine((secret) => !/^(replace_with|generate_)/i.test(secret), {
      message: 'JWT_SECRET must be a generated secret, not the example placeholder.',
    }),
  JWT_EXPIRES_IN: z.string().default('1d'),
  // Number of reverse proxies in front of the API (Render = 1). 0 means "no proxy".
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  RATE_LIMIT_API_MAX: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().positive().default(20),
});

/**
 * Validates an environment-like object and returns the typed configuration.
 * Throws an Error with a `fieldErrors` object when the configuration is invalid.
 */
export function parseEnv(source) {
  const parsed = envSchema.safeParse(source);
  const fieldErrors = parsed.success ? {} : parsed.error.flatten().fieldErrors;

  // In production the defaults for these two values are never correct, so they must be set explicitly.
  if (source.NODE_ENV === 'production') {
    for (const key of ['MONGODB_URI', 'CLIENT_ORIGIN']) {
      if (!source[key]) fieldErrors[key] = [...(fieldErrors[key] ?? []), `${key} must be set in production.`];
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw Object.assign(new Error('Invalid environment configuration.'), { fieldErrors });
  }
  const { CLIENT_ORIGIN, ...rest } = parsed.data;
  return { ...rest, CLIENT_ORIGINS: CLIENT_ORIGIN };
}

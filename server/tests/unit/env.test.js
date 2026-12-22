import { parseEnv } from '../../src/config/envSchema.js';

const SECRET = 'k3J9x0Qw7Lm2Zp8Vb5Nc1Rt6Yh4Ud3Se';
const base = { JWT_SECRET: SECRET };

describe('environment configuration', () => {
  it('applies safe development defaults', () => {
    const env = parseEnv(base);
    expect(env).toMatchObject({
      NODE_ENV: 'development', PORT: 5000, TRUST_PROXY: 0, JWT_EXPIRES_IN: '1d',
      RATE_LIMIT_API_MAX: 300, RATE_LIMIT_AUTH_MAX: 20,
      CLIENT_ORIGINS: ['http://localhost:5173'],
    });
  });

  it('accepts several client origins, normalising and de-duplicating them', () => {
    const env = parseEnv({ ...base, CLIENT_ORIGIN: 'https://app.example.test/, https://app.example.test ,http://localhost:5173' });
    expect(env.CLIENT_ORIGINS).toEqual(['https://app.example.test', 'http://localhost:5173']);
  });

  it.each(['localhost:5173', 'ftp://files.example.test', 'not a url', ' , '])('rejects the invalid origin list %p', (CLIENT_ORIGIN) => {
    expect(() => parseEnv({ ...base, CLIENT_ORIGIN })).toThrow('Invalid environment configuration.');
  });

  it.each([
    ['too short', 'short'],
    ['the example placeholder', 'GENERATE_A_UNIQUE_RANDOM_SECRET_AT_LEAST_32_CHARACTERS'],
    ['too repetitive', 'abababababababababababababababab'],
  ])('rejects a JWT secret that is %s', (_label, JWT_SECRET) => {
    expect(() => parseEnv({ JWT_SECRET })).toThrow();
  });

  it('reports which fields are invalid', () => {
    try {
      parseEnv({ JWT_SECRET: 'short', PORT: 'abc' });
      throw new Error('parseEnv should have thrown');
    } catch (error) {
      expect(Object.keys(error.fieldErrors).sort()).toEqual(['JWT_SECRET', 'PORT']);
    }
  });

  it('requires MONGODB_URI and CLIENT_ORIGIN to be set explicitly in production', () => {
    try {
      parseEnv({ ...base, NODE_ENV: 'production' });
      throw new Error('parseEnv should have thrown');
    } catch (error) {
      expect(Object.keys(error.fieldErrors).sort()).toEqual(['CLIENT_ORIGIN', 'MONGODB_URI']);
    }
    const env = parseEnv({
      ...base, NODE_ENV: 'production', MONGODB_URI: 'mongodb://db.example.test/interntrack',
      CLIENT_ORIGIN: 'https://interntrack.example.test', TRUST_PROXY: '1',
    });
    expect(env.TRUST_PROXY).toBe(1);
  });

  it('bounds the trusted proxy hop count', () => {
    expect(() => parseEnv({ ...base, TRUST_PROXY: '-1' })).toThrow();
    expect(() => parseEnv({ ...base, TRUST_PROXY: '50' })).toThrow();
  });
});

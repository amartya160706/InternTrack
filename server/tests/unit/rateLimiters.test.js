import express from 'express';
import request from 'supertest';
import { createApiLimiter, createAuthLimiter } from '../../src/middleware/rateLimiters.js';

function appWith(limiter) {
  const app = express();
  // ?ok=1 simulates a successful sign-in, anything else a failed one.
  app.post('/login', limiter, (req, res) => res.status(req.query.ok ? 200 : 401).json({}));
  return app;
}

describe('rate limiters', () => {
  it('blocks the request after the limit with a JSON 429 and rate-limit headers', async () => {
    const app = appWith(createApiLimiter(2));
    expect((await request(app).post('/login')).status).toBe(401);
    expect((await request(app).post('/login')).status).toBe(401);
    const blocked = await request(app).post('/login');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.message).toMatch(/too many requests/i);
    expect(blocked.headers).toHaveProperty('ratelimit');
  });

  it('counts only failed attempts when skipSuccessfulRequests is on', async () => {
    const app = appWith(createAuthLimiter(2, { skipSuccessfulRequests: true }));
    for (let i = 0; i < 5; i += 1) expect((await request(app).post('/login?ok=1')).status).toBe(200);
    expect((await request(app).post('/login')).status).toBe(401);
    expect((await request(app).post('/login')).status).toBe(401);
    const blocked = await request(app).post('/login');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.message).toMatch(/authentication attempts/i);
  });

  it('counts every attempt by default (used for registration)', async () => {
    const app = appWith(createAuthLimiter(2));
    expect((await request(app).post('/login?ok=1')).status).toBe(200);
    expect((await request(app).post('/login?ok=1')).status).toBe(200);
    expect((await request(app).post('/login?ok=1')).status).toBe(429);
  });
});

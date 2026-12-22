import request from 'supertest';
import app from '../../src/app.js';

// setup-env.cjs allows http://localhost:5173 and https://interntrack.example.test
describe('CORS policy', () => {
  it.each(['http://localhost:5173', 'https://interntrack.example.test'])('allows the configured origin %s', async (origin) => {
    const response = await request(app).options('/api/applications')
      .set('Origin', origin).set('Access-Control-Request-Method', 'POST').set('Access-Control-Request-Headers', 'authorization,content-type');
    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(origin);
    expect(response.headers['access-control-allow-methods']).toContain('PATCH');
  });

  it('sends no CORS headers to an origin that is not configured', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://evil.example.test');
    expect(response.headers).not.toHaveProperty('access-control-allow-origin');
  });

  it('still serves requests that carry no Origin header (curl, health checks)', async () => {
    const response = await request(app).get('/api/health');
    expect([200, 503]).toContain(response.status);
  });
});

import request from 'supertest';
import app from '../src/app.js';

describe('GET /api/health', () => {
  it('returns the API health status', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'interntrack-api' });
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const response = await request(app).get('/api/missing');
    expect(response.status).toBe(404);
    expect(response.body.error.message).toMatch(/route not found/i);
  });
});

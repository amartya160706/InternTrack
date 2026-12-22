import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../src/app.js';

describe('GET /api/health', () => {
  // readyState is a getter on the Connection prototype; shadow it on the instance for one test, then remove the shadow.
  const setReadyState = (value) => Object.defineProperty(mongoose.connection, 'readyState', { get: () => value, configurable: true });
  afterEach(() => { delete mongoose.connection.readyState; });

  it('reports ok with the database state when MongoDB is connected', async () => {
    setReadyState(1);
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'interntrack-api', database: 'connected' });
    expect(response.body.uptimeSeconds).toEqual(expect.any(Number));
  });

  it('reports a degraded state with 503 when MongoDB is not connected', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ status: 'degraded', service: 'interntrack-api', database: 'disconnected' });
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const response = await request(app).get('/api/missing');
    expect(response.status).toBe(404);
    expect(response.body.error.message).toMatch(/route not found/i);
  });
});

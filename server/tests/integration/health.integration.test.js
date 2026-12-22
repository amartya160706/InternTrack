import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../src/app.js';
import { startTestDatabase, stopTestDatabase } from './helpers.js';

describe('health endpoint against a real MongoDB', () => {
  beforeAll(startTestDatabase);
  afterAll(stopTestDatabase);

  it('reports a connected database', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'interntrack-api', database: 'connected' });
  });

  it('reports a degraded service after the database connection is closed', async () => {
    await mongoose.disconnect();
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ status: 'degraded', database: 'disconnected' });
  });
});

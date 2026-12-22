import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { errorHandler, notFoundHandler } from '../../src/middleware/errorHandler.js';
import { HttpError } from '../../src/utils/httpError.js';

function appThatThrows(error) {
  const app = express();
  app.use(express.json({ limit: '50b' }));
  app.post('/body', (req, res) => res.json({ ok: true }));
  app.get('/throw', (req, res, next) => next(error));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe('central error handler', () => {
  let logged;
  beforeEach(() => { logged = jest.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => logged.mockRestore());

  it('keeps the message of an HttpError and its status code', async () => {
    const response = await request(appThatThrows(new HttpError(409, 'Already there.'))).get('/throw');
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: { message: 'Already there.' } });
  });

  it('turns a Zod failure into a 400 listing the offending fields', async () => {
    const result = z.object({ email: z.email() }).safeParse({ email: 'nope' });
    const response = await request(appThatThrows(result.error)).get('/throw');
    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Request validation failed.');
    expect(response.body.error.issues[0].path).toEqual(['email']);
  });

  it('maps unmapped duplicate-key errors to a generic 409 without leaking details', async () => {
    const duplicate = Object.assign(new Error('E11000 duplicate key {secret}'), { code: 11000 });
    const response = await request(appThatThrows(duplicate)).get('/throw');
    expect(response.status).toBe(409);
    expect(JSON.stringify(response.body)).not.toContain('secret');
  });

  it.each(['ValidationError', 'CastError'])('maps a Mongoose %s to a 400', async (name) => {
    const response = await request(appThatThrows(Object.assign(new Error('internal detail'), { name }))).get('/throw');
    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('The submitted data is invalid.');
  });

  it('rejects malformed JSON with a 400', async () => {
    const response = await request(appThatThrows()).post('/body').set('Content-Type', 'application/json').send('{"broken":');
    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Request body must contain valid JSON.');
  });

  it('rejects an oversized body with a 413', async () => {
    const response = await request(appThatThrows()).post('/body').send({ padding: 'x'.repeat(200) });
    expect(response.status).toBe(413);
    expect(response.body.error.message).toBe('Request body is too large.');
  });

  it('hides the details of unexpected errors and logs them', async () => {
    const response = await request(appThatThrows(new Error('connection string mongodb://user:pw@host'))).get('/throw');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: { message: 'An unexpected server error occurred.' } });
    expect(logged).toHaveBeenCalled();
  });

  it('answers unknown routes with a JSON 404', async () => {
    const response = await request(appThatThrows()).get('/nowhere');
    expect(response.status).toBe(404);
    expect(response.body.error.message).toBe('Route not found: GET /nowhere');
  });
});

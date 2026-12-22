import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../../src/app.js';
import User from '../../src/modules/users/user.model.js';
import { PASSWORD, registerTestUser, resetTestDatabase, startTestDatabase, stopTestDatabase } from './helpers.js';

const base64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

describe('authentication against a real MongoDB', () => {
  beforeAll(startTestDatabase);
  afterAll(stopTestDatabase);
  beforeEach(resetTestDatabase);

  describe('registration', () => {
    it('stores a normalised user with a bcrypt hash and never returns the hash', async () => {
      const response = await request(app).post('/api/auth/register')
        .send({ name: ' Priya Nair ', email: ' Priya@Example.TEST ', password: PASSWORD });
      expect(response.status).toBe(201);
      expect(response.body.user).toMatchObject({ name: 'Priya Nair', email: 'priya@example.test' });
      expect(response.body.user).not.toHaveProperty('passwordHash');

      const stored = await User.findOne({ email: 'priya@example.test' }).select('+passwordHash').lean();
      expect(stored.passwordHash).toMatch(/^\$2[aby]\$12\$/);
      expect(stored.passwordHash).not.toContain(PASSWORD);
      expect(await bcrypt.compare(PASSWORD, stored.passwordHash)).toBe(true);
    });

    it('returns a token that identifies the new user and expires', async () => {
      const { token, user } = await registerTestUser();
      const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
      expect(payload.sub).toBe(user.id);
      expect(payload.exp).toBeGreaterThan(payload.iat);
    });

    it('builds the unique email index in MongoDB', async () => {
      const indexes = await User.collection.indexes();
      expect(indexes.some((index) => index.key.email === 1 && index.unique === true)).toBe(true);
    });

    it('rejects a duplicate email whatever its letter case', async () => {
      await registerTestUser({ email: 'taylor@example.test' });
      const response = await request(app).post('/api/auth/register')
        .send({ name: 'Other Taylor', email: 'TAYLOR@example.test', password: PASSWORD });
      expect(response.status).toBe(409);
      expect(response.body.error.message).toBe('An account with this email already exists.');
      expect(await User.countDocuments()).toBe(1);
    });

    it('lets only one of two simultaneous registrations for the same email succeed', async () => {
      const attempt = () => request(app).post('/api/auth/register')
        .send({ name: 'Racer', email: 'race@example.test', password: PASSWORD });
      const responses = await Promise.all([attempt(), attempt()]);
      expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
      expect(await User.countDocuments({ email: 'race@example.test' })).toBe(1);
    });

    it.each([
      ['no body fields', {}],
      ['a blank name', { name: '   ', email: 'a@example.test', password: PASSWORD }],
      ['a name over 80 characters', { name: 'x'.repeat(81), email: 'a@example.test', password: PASSWORD }],
      ['an invalid email', { name: 'A', email: 'not-an-email', password: PASSWORD }],
      ['a password under 10 characters', { name: 'A', email: 'a@example.test', password: 'short-pw9' }],
      ['a password over 72 characters', { name: 'A', email: 'a@example.test', password: 'x'.repeat(73) }],
      ['a password over 72 bytes (multi-byte characters)', { name: 'A', email: 'a@example.test', password: '🔒'.repeat(19) }],
      ['an unknown field', { name: 'A', email: 'a@example.test', password: PASSWORD, isAdmin: true }],
    ])('rejects registration with %s and stores nothing', async (_label, body) => {
      const response = await request(app).post('/api/auth/register').send(body);
      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe('Request validation failed.');
      expect(await User.countDocuments()).toBe(0);
    });

    it('rejects a malformed JSON body', async () => {
      const response = await request(app).post('/api/auth/register').set('Content-Type', 'application/json').send('{"name":');
      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe('Request body must contain valid JSON.');
    });
  });

  describe('login', () => {
    it('signs in with the right password, ignoring email case and surrounding spaces', async () => {
      const { user } = await registerTestUser({ email: 'sam@example.test' });
      const response = await request(app).post('/api/auth/login').send({ email: '  SAM@Example.Test ', password: PASSWORD });
      expect(response.status).toBe(200);
      expect(response.body.user.id).toBe(user.id);
      const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${response.body.token}`);
      expect(me.status).toBe(200);
      expect(me.body.user).toMatchObject({ id: user.id, email: 'sam@example.test' });
    });

    it('answers a wrong password and an unknown email identically', async () => {
      await registerTestUser({ email: 'sam@example.test' });
      const wrongPassword = await request(app).post('/api/auth/login').send({ email: 'sam@example.test', password: 'wrong-password-1' });
      const unknownEmail = await request(app).post('/api/auth/login').send({ email: 'nobody@example.test', password: PASSWORD });
      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(unknownEmail.body).toEqual(wrongPassword.body);
      expect(wrongPassword.body.error.message).toBe('Invalid email or password.');
    });

    it('rejects a login request with missing fields', async () => {
      const response = await request(app).post('/api/auth/login').send({ email: 'sam@example.test' });
      expect(response.status).toBe(400);
    });
  });

  describe('token verification', () => {
    const protectedRoutes = ['/api/auth/me', '/api/applications', '/api/applications/stats'];

    it.each(protectedRoutes)('requires a token on GET %s', async (path) => {
      const response = await request(app).get(path);
      expect(response.status).toBe(401);
    });

    it('rejects expired, wrongly signed, unsigned and malformed tokens', async () => {
      const { user } = await registerTestUser();
      const sign = (secret, expiresIn) => jwt.sign({}, secret, { algorithm: 'HS256', subject: user.id, expiresIn });
      const unsigned = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
      const tokens = [
        sign(process.env.JWT_SECRET, '-1s'),
        sign('a-completely-different-secret-value-000', '1h'),
        unsigned,
        'not-a-jwt',
      ];
      for (const token of tokens) {
        const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
        expect(response.status).toBe(401);
      }
    });

    it('rejects a correctly signed token once its user has been deleted', async () => {
      const { user, auth } = await registerTestUser();
      expect((await request(app).get('/api/auth/me').set(auth)).status).toBe(200);
      await User.deleteOne({ _id: user.id });
      expect((await request(app).get('/api/auth/me').set(auth)).status).toBe(401);
      expect((await request(app).get('/api/applications').set(auth)).status).toBe(401);
      expect((await request(app).post('/api/applications').set(auth).send({ companyName: 'X', role: 'Y' })).status).toBe(401);
    });
  });
});

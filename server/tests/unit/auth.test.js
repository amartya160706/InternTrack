import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const mockUser = {
  create: jest.fn(),
  findOne: jest.fn(),
  findById: jest.fn(),
  exists: jest.fn(),
};

jest.unstable_mockModule('../../src/modules/users/user.model.js', () => ({ default: mockUser }));

const { default: app } = await import('../../src/app.js');
const request = (await import('supertest')).default;
const jwtSecret = process.env.JWT_SECRET;

const userId = '65aa00000000000000000001';
const account = {
  _id: userId,
  name: 'Taylor Student',
  email: 'taylor@example.com',
  passwordHash: '',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

function authToken() {
  return jwt.sign({}, jwtSecret, { algorithm: 'HS256', subject: userId, expiresIn: '1h' });
}

describe('authentication API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUser.exists.mockResolvedValue({ _id: userId });
  });

  it('registers a user, stores a bcrypt hash, and returns a token without the hash', async () => {
    mockUser.create.mockImplementation(async (input) => ({ ...account, ...input }));
    const response = await request(app).post('/api/auth/register').send({
      name: ' Taylor Student ', email: ' TAYLOR@EXAMPLE.COM ', password: 'sufficiently-strong-passphrase',
    });
    expect(response.status).toBe(201);
    expect(mockUser.create).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Taylor Student', email: 'taylor@example.com', passwordHash: expect.any(String),
    }));
    const storedHash = mockUser.create.mock.calls[0][0].passwordHash;
    expect(storedHash).not.toBe('sufficiently-strong-passphrase');
    expect(await bcrypt.compare('sufficiently-strong-passphrase', storedHash)).toBe(true);
    expect(response.body.user).toMatchObject({ id: userId, name: 'Taylor Student', email: 'taylor@example.com' });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    const payload = jwt.verify(response.body.token, jwtSecret, { algorithms: ['HS256'] });
    expect(payload.sub).toBe(userId);
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  it('returns 409 for a MongoDB duplicate email error without exposing database details', async () => {
    mockUser.create.mockRejectedValue(Object.assign(new Error('private db detail'), { code: 11000 }));
    const response = await request(app).post('/api/auth/register').send({
      name: 'Taylor', email: 'taylor@example.com', password: 'sufficiently-strong-passphrase',
    });
    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/already exists/i);
    expect(JSON.stringify(response.body)).not.toContain('private db detail');
  });

  it('rejects invalid registration fields before database access', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: ' ', email: 'not-an-email', password: 'sufficiently-strong-passphrase',
    });
    expect(response.status).toBe(400);
    expect(response.body.error.issues.length).toBeGreaterThan(0);
    expect(mockUser.create).not.toHaveBeenCalled();
  });

  it('rejects weak passwords', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Taylor', email: 'taylor@example.com', password: 'short',
    });
    expect(response.status).toBe(400);
    expect(mockUser.create).not.toHaveBeenCalled();
  });

  it('logs in with normalized email and returns safe user information', async () => {
    const hash = await bcrypt.hash('sufficiently-strong-passphrase', 4);
    mockUser.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue({ ...account, passwordHash: hash }) });
    const response = await request(app).post('/api/auth/login').send({
      email: ' TAYLOR@EXAMPLE.COM ', password: 'sufficiently-strong-passphrase',
    });
    expect(response.status).toBe(200);
    expect(mockUser.findOne).toHaveBeenCalledWith({ email: 'taylor@example.com' });
    expect(response.body.user).toMatchObject({ id: userId, email: 'taylor@example.com' });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('uses the same generic response for an incorrect password and nonexistent account', async () => {
    const hash = await bcrypt.hash('different-password', 4);
    mockUser.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue({ ...account, passwordHash: hash }) });
    const incorrect = await request(app).post('/api/auth/login').send({
      email: 'taylor@example.com', password: 'incorrect-password',
    });
    mockUser.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
    const missing = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com', password: 'any-valid-length-password',
    });
    expect(incorrect.status).toBe(401);
    expect(missing.status).toBe(401);
    expect(incorrect.body.error.message).toBe('Invalid email or password.');
    expect(missing.body.error.message).toBe(incorrect.body.error.message);
  });

  it('rejects missing, malformed, invalid, and expired tokens', async () => {
    const expired = jwt.sign({}, jwtSecret, { algorithm: 'HS256', subject: userId, expiresIn: '-1s' });
    const responses = await Promise.all([
      request(app).get('/api/auth/me'),
      request(app).get('/api/auth/me').set('Authorization', 'Bearer'),
      request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-jwt'),
      request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([401, 401, 401, 401]);
    expect(mockUser.findById).not.toHaveBeenCalled();
  });

  it('returns the authenticated user for a valid token', async () => {
    mockUser.findById.mockResolvedValue(account);
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${authToken()}`);
    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ id: userId, name: 'Taylor Student', email: 'taylor@example.com' });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(mockUser.findById).toHaveBeenCalledWith(userId);
  });

  it('rejects a validly signed token when the user account no longer exists', async () => {
    mockUser.exists.mockResolvedValueOnce(null);
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${authToken()}`);
    expect(response.status).toBe(401);
    expect(mockUser.findById).not.toHaveBeenCalled();
  });

  it('answers 500 without details when the user lookup itself fails', async () => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockUser.exists.mockRejectedValueOnce(new Error('connection reset by mongodb://user:secret@host'));
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${authToken()}`);
    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toContain('secret');
    logged.mockRestore();
  });

  it('sanitizes unexpected database errors', async () => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockUser.create.mockRejectedValue(new Error('mongodb://private-user:private-password@db.internal/private-db'));
    const response = await request(app).post('/api/auth/register').send({
      name: 'Taylor', email: 'taylor@example.com', password: 'sufficiently-strong-passphrase',
    });
    expect(response.status).toBe(500);
    expect(response.body.error.message).toBe('An unexpected server error occurred.');
    expect(JSON.stringify(response.body)).not.toMatch(/private-user|private-password|db\.internal/);
    expect(logged).toHaveBeenCalled(); // the failure is logged server-side, just never sent to the client
    logged.mockRestore();
  });
});

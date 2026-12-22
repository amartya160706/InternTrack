import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../../src/app.js';
import User from '../../src/modules/users/user.model.js';
import Application from '../../src/modules/applications/application.model.js';

export const PASSWORD = 'a-sufficiently-long-password';

let memoryServer;
let testUri;

/**
 * Connects to a throwaway MongoDB. By default a private in-memory mongod is started for the
 * test file; set TEST_MONGODB_URI to use an existing server instead. Either way the database
 * name must contain "test" so these suites can never write to a real database by mistake.
 */
export async function startTestDatabase() {
  testUri = process.env.TEST_MONGODB_URI;
  if (!testUri) {
    memoryServer = await MongoMemoryServer.create();
    testUri = memoryServer.getUri('interntrack_test');
  }
  await mongoose.connect(testUri);
  if (!/test/i.test(mongoose.connection.name)) {
    const name = mongoose.connection.name;
    await mongoose.disconnect();
    throw new Error(`Refusing to run integration tests against database "${name}": its name must contain "test".`);
  }
  await Promise.all([User.init(), Application.init()]);
}

export const getTestUri = () => testUri;

export async function resetTestDatabase() {
  await Promise.all([User.deleteMany({}), Application.deleteMany({})]);
}

export async function stopTestDatabase() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
  memoryServer = undefined;
}

let userCounter = 0;

/** Registers a real account through the API and returns its user, token and ready-made auth header. */
export async function registerTestUser(overrides = {}) {
  userCounter += 1;
  const body = { name: `Test User ${userCounter}`, email: `user${userCounter}@example.test`, password: PASSWORD, ...overrides };
  const response = await request(app).post('/api/auth/register').send(body);
  if (response.status !== 201) {
    throw new Error(`Could not register test user: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { ...response.body, credentials: body, auth: { Authorization: `Bearer ${response.body.token}` } };
}

export const sampleApplication = (overrides = {}) => ({
  companyName: 'Northstar Labs',
  role: 'Backend Intern',
  status: 'Applied',
  applicationDate: '2026-03-02',
  jobUrl: 'https://jobs.example.test/northstar',
  jobDescription: 'Build and maintain REST APIs.',
  notes: 'Referred by a friend.',
  ...overrides,
});

import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import User from '../../src/modules/users/user.model.js';
import Application from '../../src/modules/applications/application.model.js';

describe('database connection helper', () => {
  let mongod;
  beforeAll(async () => { mongod = await MongoMemoryServer.create(); });
  afterAll(async () => { await mongod.stop(); });

  it('connects, waits for the indexes to exist, and disconnects', async () => {
    const info = jest.spyOn(console, 'info').mockImplementation(() => {});
    await connectDatabase(mongod.getUri('interntrack_test'));
    expect(mongoose.connection.readyState).toBe(1);
    const [userIndexes, applicationIndexes] = await Promise.all([User.collection.indexes(), Application.collection.indexes()]);
    expect(userIndexes.some((index) => index.key.email === 1 && index.unique)).toBe(true);
    expect(applicationIndexes.some((index) => index.key.userId === 1 && index.key.applicationDate === -1)).toBe(true);
    await disconnectDatabase();
    expect(mongoose.connection.readyState).toBe(0);
    info.mockRestore();
  });

  it('fails fast with a clear error when the server cannot be reached', async () => {
    await expect(connectDatabase('mongodb://127.0.0.1:1/interntrack_test', { serverSelectionTimeoutMS: 500 })).rejects.toThrow();
  });
});

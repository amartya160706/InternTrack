import mongoose from 'mongoose';
import { env } from './env.js';
import User from '../modules/users/user.model.js';
import Application from '../modules/applications/application.model.js';

export async function connectDatabase(uri = env.MONGODB_URI, { serverSelectionTimeoutMS = 10000 } = {}) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS });
  // Wait until the indexes exist. The unique email index is what actually prevents two accounts
  // from registering the same address at the same moment, so the API must not serve requests before it is built.
  await Promise.all([User.init(), Application.init()]);
  console.info('Connected to MongoDB');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

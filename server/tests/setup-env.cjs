process.env.NODE_ENV = 'test';
do {
  process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');
} while (new Set(process.env.JWT_SECRET).size < 16);

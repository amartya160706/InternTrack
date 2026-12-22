// Runs before every test file. Gives the app a complete, throwaway configuration so tests
// never depend on (or touch) a developer's real .env file or database.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/interntrack_test_never_connected';
process.env.CLIENT_ORIGIN = 'http://localhost:5173,https://interntrack.example.test';
process.env.TRUST_PROXY = '0';
// High limits so functional tests are not throttled; the limiters have their own tests.
process.env.RATE_LIMIT_API_MAX = '100000';
process.env.RATE_LIMIT_AUTH_MAX = '100000';
do {
  process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');
} while (new Set(process.env.JWT_SECRET).size < 16);

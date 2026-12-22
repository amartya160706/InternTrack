import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createApiLimiter } from './middleware/rateLimiters.js';
import authRoutes from './modules/auth/auth.routes.js';
import applicationRoutes from './modules/applications/application.routes.js';

const app = express();
const allowedOrigins = new Set(env.CLIENT_ORIGINS);

app.disable('x-powered-by');
// Behind a reverse proxy (Render) the real client IP is in X-Forwarded-For. Trusting exactly
// the configured number of hops keeps rate limiting accurate without letting clients spoof it.
app.set('trust proxy', env.TRUST_PROXY);
app.use(helmet());
app.use(cors({
  // Browsers send an Origin header on cross-origin calls. Requests without one (curl, health
  // checks, server-to-server) are not subject to CORS and are let through.
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  maxAge: 600,
}));
app.use(express.json({ limit: '1mb' }));
if (env.NODE_ENV !== 'test') app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Registered before the rate limiter so platform health checks never count against a client's quota.
app.get('/api/health', (req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  res.status(databaseReady ? 200 : 503).json({
    status: databaseReady ? 'ok' : 'degraded',
    service: 'interntrack-api',
    database: databaseReady ? 'connected' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.use('/api', createApiLimiter(env.RATE_LIMIT_API_MAX));
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

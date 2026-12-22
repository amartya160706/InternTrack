import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { message: `Route not found: ${req.method} ${req.originalUrl}` } });
}

/**
 * Central error handler. Every failure leaves the API as { error: { message } }.
 * Expected errors (HttpError, validation, malformed JSON) keep their message; anything
 * unexpected becomes a generic 500 so database details never reach the client.
 */
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = Number.isInteger(error?.statusCode) ? error.statusCode : 500;
  let message = status >= 500 ? 'An unexpected server error occurred.' : error?.message;

  if (error?.code === 11000) {
    // Register maps this to a friendly message itself; this is the safety net for any other unique index.
    status = 409;
    message = 'A record with the same unique value already exists.';
  } else if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    status = 400;
    message = 'The submitted data is invalid.';
  } else if (error?.name === 'ZodError') {
    status = 400;
    message = 'Request validation failed.';
  } else if (error?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body must contain valid JSON.';
  } else if (error?.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  }

  if (status >= 500) {
    // Only the error name is logged in production: messages can contain connection strings.
    console.error(`Request failed: ${req.method} ${req.path}`, env.NODE_ENV === 'production' ? error?.name : error);
  }

  const response = { error: { message } };
  if (error?.name === 'ZodError') {
    response.error.issues = error.issues.map(({ path, message: issueMessage }) => ({ path, message: issueMessage }));
  }
  return res.status(status).json(response);
}

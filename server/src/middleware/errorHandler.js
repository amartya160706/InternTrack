export function notFoundHandler(req, res, next) {
  res.status(404).json({ error: { message: `Route not found: ${req.method} ${req.originalUrl}` } });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  let message = status >= 500 ? 'An unexpected server error occurred.' : error.message;

  if (error?.code === 11000) {
    status = 409;
    message = 'An account with this email already exists.';
  } else if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    status = 400;
    message = 'The submitted data is invalid.';
  } else if (error?.name === 'ZodError') {
    status = 400;
    message = 'Request validation failed.';
  } else if (error?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body must contain valid JSON.';
  }

  if (status >= 500) console.error('Request failed:', error?.name || 'Error');

  const response = { error: { message } };
  if (error?.name === 'ZodError') {
    response.error.issues = error.issues.map(({ path, message: issueMessage }) => ({ path, message: issueMessage }));
  }
  return res.status(status).json(response);
}

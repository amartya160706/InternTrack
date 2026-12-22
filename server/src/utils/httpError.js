/**
 * An error that is safe to show to the client.
 * Services throw this for expected failures (wrong password, duplicate email, ...);
 * the error handler turns it into a JSON response with the given status code.
 */
export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

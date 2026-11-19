// carry an HTTP status and a short machine-readable code;
// the frontend shows its own translated text based on `code`
class HttpError extends Error {
  constructor(statusCode, code, message) {
    super(message || code);
    this.statusCode = statusCode;
    this.code = code;
  }
}

// shortcuts for the statuses the API uses
const badRequest = (code, message) => new HttpError(400, code, message);
const unauthorized = (code = "unauthorized", message = "Not signed in") => new HttpError(401, code, message);
const forbidden = (code = "forbidden", message = "Not allowed") => new HttpError(403, code, message);
const notFound = (code = "not_found", message = "Not found") => new HttpError(404, code, message);
const conflict = (code, message) => new HttpError(409, code, message);
const tooMany = (code = "too_many_requests", message = "Too many attempts, try again later") => new HttpError(429, code, message);

module.exports = { HttpError, badRequest, unauthorized, forbidden, notFound, conflict, tooMany };

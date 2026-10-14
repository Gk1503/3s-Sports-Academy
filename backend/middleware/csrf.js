import { ApiError } from '../utils/ApiError.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Cookie-authenticated APIs need CSRF protection. Requiring a custom header forces
 * browsers to send a CORS preflight, which our strict origin allow-list rejects for
 * foreign sites. Plain HTML forms cannot set custom headers.
 */
export function requireCsrfHeader(req, _res, next) {
  if (SAFE.has(req.method)) return next();
  if (req.get('X-Requested-With') !== 'XMLHttpRequest') {
    return next(ApiError.forbidden('Missing required request header'));
  }
  next();
}

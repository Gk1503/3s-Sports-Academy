import { ApiError } from '../utils/ApiError.js';

/**
 * Validate request parts against zod schemas.
 * Express 5 makes req.query read-only, so parsed values are exposed on req.valid.
 */
export const validate = (schemas) => (req, _res, next) => {
  req.valid = req.valid || {};
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
      return next(ApiError.badRequest('Validation failed', details));
    }
    req.valid[part] = result.data;
  }
  next();
};

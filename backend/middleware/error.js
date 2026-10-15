import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, _next) {
  let error = err;

  if (err instanceof mongoose.Error.CastError) {
    error = ApiError.badRequest(`Invalid value for ${err.path}`);
  }

  if (!(error instanceof ApiError)) {
    logger.error('Unhandled error', { message: err?.message, stack: err?.stack, path: req.originalUrl });
    error = new ApiError(500, 'Something went wrong. Please try again later.', { code: 'INTERNAL' });
  } else if (error.status >= 500) {
    logger.error(error.message, { path: req.originalUrl });
  }

  res.status(error.status).json({
    success: false,
    error: { code: error.code, message: error.message, ...(error.details && { details: error.details }) },
  });
}

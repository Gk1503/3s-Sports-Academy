import mongoose from 'mongoose';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/env.js';

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, _next) {
  let error = err;

  if (err instanceof mongoose.Error.ValidationError) {
    error = ApiError.badRequest('Validation failed', Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })));
  } else if (err instanceof mongoose.Error.CastError) {
    error = ApiError.badRequest(`Invalid value for ${err.path}`);
  } else if (err?.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    error = ApiError.conflict(`A record with this ${fields.join(', ') || 'value'} already exists`, { fields });
  } else if (err instanceof multer.MulterError) {
    error = ApiError.badRequest(err.code === 'LIMIT_FILE_SIZE' ? `File is too large (max ${config.MAX_UPLOAD_MB}MB)` : err.message);
  } else if (err?.type === 'entity.parse.failed') {
    error = ApiError.badRequest('Malformed JSON body');
  } else if (err?.type === 'entity.too.large') {
    error = new ApiError(413, 'Request body is too large');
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

import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON request body';
    errors = [];
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'}`;
    errors = [{ field: err.path || 'id', message: 'Must be a valid ObjectId' }];
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err?.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || {});
    message = duplicateFields.length
      ? `Duplicate value for: ${duplicateFields.join(', ')}`
      : 'Duplicate resource conflict';
    errors = duplicateFields.map((field) => ({
      field,
      message: `${field} already exists`,
    }));
  } else if (err?.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
    errors = [];
  } else if (err?.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
    errors = [];
  } else if (!(err instanceof ApiError)) {
    if (env.NODE_ENV === 'production') {
      statusCode = 500;
      message = 'Internal server error';
      errors = [];
    }
  }

  if (env.NODE_ENV !== 'test' && statusCode >= 500) {
    console.error('[ERROR]', err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}


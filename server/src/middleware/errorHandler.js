const AppError = require('../utils/AppError');

const normalizeError = (error) => {
  if (error instanceof AppError && error.isOperational && Number.isInteger(error.statusCode)
      && error.statusCode >= 400 && error.statusCode < 500) {
    return error;
  }

  if (error.code === 11000) {
    const keys = error.keyPattern || error.keyValue || {};
    if (Object.hasOwn(keys, 'email')) {
      return new AppError('Email already in use', 409);
    }
    if (['user', 'category', 'month'].every((field) => Object.hasOwn(keys, field))) {
      return new AppError('Budget for this category and month already exists', 409);
    }
    return new AppError('A record with these details already exists', 409);
  }

  if (error.name === 'ValidationError') {
    const errors = Object.keys(error.errors || {}).map((field) => ({
      field,
      message: 'Invalid value',
    }));
    return new AppError('Validation failed', 400, errors);
  }
  if (error.name === 'CastError') {
    return new AppError('Invalid value', 400);
  }
  if (error.type === 'entity.parse.failed' && error.status === 400) {
    return new AppError('Invalid JSON request body', 400);
  }
  if (error.type === 'entity.too.large' && error.status === 413) {
    return new AppError('Request body is too large', 413);
  }
  if (error.status === 415 && ['encoding.unsupported', 'charset.unsupported'].includes(error.type)) {
    return new AppError('Unsupported request body encoding', 415);
  }
  if (error.name === 'TokenExpiredError') {
    return new AppError('Token has expired', 401);
  }
  if (error.name === 'JsonWebTokenError') {
    return new AppError('Invalid token', 401);
  }
  if (error.name === 'NotBeforeError') {
    return new AppError('Authentication failed', 401);
  }
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    // Express can log the delegated error, so pass a safe replacement.
    return next(new Error('Request failed after response headers were sent'));
  }

  const error = normalizeError(err || {});
  if (!error) {
    const frames = typeof err?.stack === 'string'
      ? err.stack.split('\n').slice(1).flatMap((line) => {
        const match = line.match(/^\s+at .*[\\/]server[\\/]src[\\/]([\w./\\-]+:\d+:\d+)\)?$/);
        return match ? [match[1]] : [];
      })
      : [];
    console.error('Unexpected API error', req.method, ...frames);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }

  const body = { success: false, message: error.message };
  if (error.errors?.length) body.errors = error.errors;
  return res.status(error.statusCode).json(body);
};

const notFound = (req, res, next) => next(new AppError('Route not found', 404));

module.exports = { errorHandler, notFound };

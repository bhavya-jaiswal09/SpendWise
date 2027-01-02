const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { JWT_ALGORITHM, getTokenExpiry } = require('../utils/tokenUtils');
const readRateLimitConfig = require('./rateLimit');
const readHttpSecurityConfig = require('./httpSecurity');

const validateConfig = (env) => {
  const errors = [...readRateLimitConfig(env).errors, ...readHttpSecurityConfig(env).errors];
  if (!env.MONGODB_URI?.trim()) {
    errors.push('MONGODB_URI is required');
  } else {
    try {
      // The driver parses configuration here. It connects only on connect().
      new mongoose.mongo.MongoClient(env.MONGODB_URI);
    } catch {
      errors.push('MONGODB_URI is invalid');
    }
  }

  if (!env.JWT_SECRET?.trim()) {
    errors.push('JWT_SECRET is required');
  }

  try {
    // Use the same duration parser as token issuance, with a throwaway key.
    const token = jwt.sign({}, 'expiry-validation', {
      algorithm: JWT_ALGORITHM,
      expiresIn: getTokenExpiry(env),
    });
    const { iat, exp } = jwt.decode(token);
    if (!Number.isSafeInteger(exp) || exp <= iat) {
      errors.push('JWT_EXPIRY must produce a future expiration');
    }
  } catch {
    errors.push('JWT_EXPIRY is invalid');
  }

  const port = env.PORT === undefined ? 5000 : Number(env.PORT);
  if ((env.PORT !== undefined && !/^\d+$/.test(env.PORT)) ||
      !Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push('PORT must be an integer from 1 to 65535');
  }

  if (env.NODE_ENV !== undefined && !['development', 'production', 'test'].includes(env.NODE_ENV)) {
    errors.push('NODE_ENV must be development, production, or test');
  }

  return { port, errors };
};

module.exports = validateConfig;

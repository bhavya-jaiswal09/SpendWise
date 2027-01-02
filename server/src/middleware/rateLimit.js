const { rateLimit } = require('express-rate-limit');
const AppError = require('../utils/AppError');

const createLimiter = (policy, { login = false, trustProxy } = {}) => rateLimit({
  ...policy,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  ipv6Subnet: 56,
  // Without a trusted proxy Express deliberately ignores forwarded client IPs.
  validate: { xForwardedForHeader: Boolean(trustProxy), forwardedHeader: false },
  skip: (req) => req.method === 'OPTIONS',
  skipSuccessfulRequests: login,
  // Keep only client-side failures in the login bucket. Blocked retries and
  // backend errors should not extend the penalty.
  requestWasSuccessful: (_req, res) =>
    res.statusCode < 400 || res.statusCode === 429 || res.statusCode >= 500,
  handler: (_req, _res, next) =>
    next(new AppError('Too many requests. Please try again later.', 429)),
});

module.exports = createLimiter;

const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');
const { verifyBearerToken } = require('../utils/tokenUtils');

const protect = asyncHandler(async (req, res, next) => {
  const { id, tokenHash } = verifyBearerToken(req.headers.authorization);
  if (await RevokedToken.exists({ tokenHash })) {
    throw new AppError('Token has been revoked', 401);
  }

  const user = await User.findById(id).select('_id role').lean();
  if (!user) {
    throw new AppError('Authentication required', 401);
  }

  req.user = { id: user._id.toString(), role: user.role };
  return next();
});

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError('Insufficient permissions', 403));
  }
  return next();
};

module.exports = { protect, authorize };

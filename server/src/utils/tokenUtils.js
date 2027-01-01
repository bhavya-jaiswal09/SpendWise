const { createHash, randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');
const validator = require('validator');
const AppError = require('./AppError');

const JWT_ALGORITHM = 'HS256';
const getTokenExpiry = (env = process.env) => env.JWT_EXPIRY || '7d';

/**
 * Generates a JWT token for authenticated user.
 * 
 * @param {string} userId - The user's MongoDB ObjectId
 * @param {string} role - The user's role (user or admin)
 * @returns {string} Signed JWT token
 */
const generateToken = (userId, role) => {
  const payload = {
    id: userId,
    role: role,
  };

  const secret = process.env.JWT_SECRET;
  const expiresIn = getTokenExpiry();

  return jwt.sign(payload, secret, { algorithm: JWT_ALGORITHM, expiresIn, jwtid: randomUUID() });
};

/**
 * Verifies a JWT token.
 * 
 * @param {string} token - The JWT token to verify
 * @returns {object} Decoded token payload if valid
 * @throws {Error} If token is invalid or expired
 */
const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET;
  const decoded = jwt.verify(token, secret, { algorithms: [JWT_ALGORITHM] });

  if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded) ||
      typeof decoded.id !== 'string' || !validator.isMongoId(decoded.id) ||
      !Number.isSafeInteger(decoded.exp) || decoded.exp <= 0 || decoded.exp > 8_640_000_000_000) {
    throw new jwt.JsonWebTokenError('Invalid token claims');
  }

  return decoded;
};

const verifyBearerToken = (authorization) => {
  if (!authorization || !authorization.startsWith('Bearer ')) {
    throw new AppError('No authentication token provided', 401);
  }

  const token = authorization.substring(7);
  const { id, exp } = verifyToken(token);
  return {
    id,
    tokenHash: createHash('sha256').update(token, 'utf8').digest('hex'),
    expiresAt: new Date(exp * 1000),
  };
};

module.exports = {
  JWT_ALGORITHM,
  generateToken,
  getTokenExpiry,
  verifyToken,
  verifyBearerToken,
};

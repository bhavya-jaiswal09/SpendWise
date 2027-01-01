const bcrypt = require('bcryptjs');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');
const { generateToken, verifyBearerToken } = require('../utils/tokenUtils');

// Public fixture hash at the same cost as newly created accounts.
const DUMMY_PASSWORD_HASH = '$2b$10$SbtwRrRtcaMNYQDByUacsuufaRjeb3jSOcvwCYX4H9JWcd/alkNVq';

/**
 * Register a new user.
 * 
 * Checks for duplicate email and creates the user with a hashed password.
 * Never returns password or password hash.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // Check if email already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('Email already in use', 409);
  }

  // Create new user (password is hashed by pre-save middleware)
  const newUser = await User.create({
    name,
    email,
    password,
    // role defaults to 'user' in schema
  });

  // Generate JWT
  const token = generateToken(newUser._id, newUser.role);

  // Return user info without password
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    },
  });
});

/**
 * Login an existing user.
 * 
 * Compares the supplied password with the bcrypt hash and generates a JWT.
 * Never returns password or password hash.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user by email (explicitly select password field since it's hidden by default)
  const user = await User.findOne({ email }).select(
    '+password'
  );

  // Missing accounts still perform a bcrypt comparison.
  const isPasswordValid = user
    ? await user.matchPassword(password)
    : await bcrypt.compare(password, DUMMY_PASSWORD_HASH);

  if (!user || !isPasswordValid) {
    throw new AppError('Invalid credentials', 401);
  }

  // Generate JWT
  const token = generateToken(user._id, user.role);

  // Return user info without password
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  const { tokenHash, expiresAt } = verifyBearerToken(req.headers.authorization);

  try {
    await RevokedToken.updateOne(
      { tokenHash },
      { $setOnInsert: { expiresAt } },
      { upsert: true, runValidators: true }
    );
  } catch (error) {
    // Concurrent requests can race to insert the same digest.
    if (error.code !== 11000 || error.keyValue?.tokenHash !== tokenHash) throw error;
  }

  res.status(200).json({
    success: true,
    message: 'Logout successful',
  });
});

/**
 * Get current authenticated user.
 * 
 * Protected endpoint - user info comes from JWT middleware.
 * Used for session restoration on page refresh.
 */
const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('_id name email role').lean();

  if (!user) {
    throw new AppError('Authentication required', 401);
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

module.exports = {
  register,
  login,
  logout,
  getCurrentUser,
};

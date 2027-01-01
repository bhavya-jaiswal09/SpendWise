const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');
const { getNewPasswordError } = require('../utils/passwordPolicy');

const pendingPasswordHashes = new WeakMap();

/**
 * User Schema
 * 
 * Stores user account information including authentication credentials.
 * Password is automatically hashed via pre-save middleware.
 * Supports role-based authorization (user, admin).
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must not exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      validate: [validator.isEmail, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      validate: {
        validator(password) {
          return !this.isModified('password') ||
            pendingPasswordHashes.get(this) === password ||
            !getNewPasswordError(password);
        },
        message: 'Password does not meet the new password requirements',
      },
      select: false, // Don't include password by default in queries
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Pre-save middleware: Hash password before saving to database.
 * Only runs if password field is modified (new user or password change).
 */
userSchema.pre('save', async function () {
  // A failed write can leave this document holding the hash from its first attempt.
  if (!this.isModified('password') || pendingPasswordHashes.get(this) === this.password) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 10);
  pendingPasswordHashes.set(this, this.password);
});

userSchema.post('save', function (doc) {
  pendingPasswordHashes.delete(doc);
});

/**
 * Instance method: Compare supplied password with stored bcrypt hash.
 * Returns boolean indicating whether passwords match.
 */
userSchema.methods.matchPassword = async function (suppliedPassword) {
  return await bcrypt.compare(suppliedPassword, this.password);
};

/**
 * Instance method: Return user data without sensitive fields.
 * Used to build API responses.
 */
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  return user;
};

module.exports = mongoose.model('User', userSchema);

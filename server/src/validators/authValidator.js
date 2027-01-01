const validator = require('validator');
const { getNewPasswordError } = require('../utils/passwordPolicy');
const { validateBody, trimmedText } = require('./commonValidator');

const emailRule = (input) => {
  if (typeof input !== 'string') return { message: 'Must be a string' };
  const value = input.trim().toLowerCase();
  return validator.isEmail(value) ? { value } : { message: 'Invalid email address' };
};

const requiredPassword = (value) => {
  if (typeof value !== 'string') return { message: 'Must be a string' };
  if (!value.length) return { message: 'This field is required' };
  return { value };
};

const newPassword = (value) => {
  const message = getNewPasswordError(value);
  return message ? { message } : { value };
};

const validateRegistration = validateBody({
  name: trimmedText(2, 100),
  email: emailRule,
  password: newPassword,
  confirmPassword: requiredPassword,
}, {
  required: ['name', 'email', 'password', 'confirmPassword'],
  check(values, errors) {
    if (values.password !== undefined && values.confirmPassword !== undefined &&
        values.password !== values.confirmPassword) {
      errors.push({ field: 'confirmPassword', message: 'Passwords do not match' });
    }
  },
});

const validateLogin = validateBody({
  email: emailRule,
  password: requiredPassword,
}, { required: ['email', 'password'] });

module.exports = { validateRegistration, validateLogin };

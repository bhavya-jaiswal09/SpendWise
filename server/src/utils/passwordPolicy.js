const validator = require('validator');

const minLength = 8;
const maxBytes = 72;
const strengthOptions = { minLength, minUppercase: 1, minLowercase: 1, minNumbers: 1, minSymbols: 1 };

const getNewPasswordError = (password) => {
  if (typeof password !== 'string') return 'Must be a string';
  if (!password.length) return 'This field is required';
  if (Buffer.byteLength(password, 'utf8') > maxBytes) {
    return `Must be at most ${maxBytes} UTF-8 bytes`;
  }
  if (Array.from(password).length < minLength ||
      !validator.isStrongPassword(password, strengthOptions) ||
      !/[\p{P}\p{S}]/u.test(password)) {
    return `Must be at least ${minLength} characters and include an uppercase letter, a lowercase letter, a number, and a special character`;
  }
};

module.exports = { getNewPasswordError };

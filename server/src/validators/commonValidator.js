const validator = require('validator');
const AppError = require('../utils/AppError');

const validationError = (errors) => new AppError('Validation failed', 400, errors);

const validateId = (req, res, next) => {
  const { id } = req.params;
  if (typeof id !== 'string' || !validator.isMongoId(id)) {
    return next(validationError([{ field: 'id', message: 'Invalid resource ID' }]));
  }
  return next();
};

const validateBody = (rules, { required = [], check } = {}) => (req, res, next) => {
  const body = req.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return next(validationError([{ field: 'body', message: 'Request body must be an object' }]));
  }

  const errors = [];
  const values = {};
  for (const [field, rule] of Object.entries(rules)) {
    if (!Object.hasOwn(body, field) || body[field] === undefined) {
      if (required.includes(field)) errors.push({ field, message: 'This field is required' });
      continue;
    }

    const result = rule(body[field]);
    if (result.message) errors.push({ field, message: result.message });
    else values[field] = result.value;
  }

  if (check) check(values, errors);
  if (errors.length) return next(validationError(errors));

  // Controllers receive only fields this endpoint accepts.
  req.body = values;
  return next();
};

const trimmedText = (min, max) => (input) => {
  if (typeof input !== 'string') return { message: 'Must be a string' };
  const value = input.trim();
  if (value.length < min) return { message: `Must be at least ${min} characters` };
  if (value.length > max) return { message: `Must be at most ${max} characters` };
  return { value };
};

const positiveNumber = (value) => {
  if (!Number.isFinite(value)) return { message: 'Must be a finite number' };
  if (value <= 0) return { message: 'Must be greater than zero' };
  return { value };
};

const oneOf = (choices) => (value) =>
  typeof value === 'string' && choices.includes(value)
    ? { value }
    : { message: 'Must be a supported value' };

module.exports = { validateBody, validateId, trimmedText, positiveNumber, oneOf };

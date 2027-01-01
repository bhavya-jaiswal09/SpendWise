const validator = require('validator');
const Expense = require('../models/Expense');
const { validateBody, trimmedText, positiveNumber, oneOf } = require('./commonValidator');

const dateRule = (value) => {
  const isoShape = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
  if (typeof value !== 'string' || !isoShape.test(value) ||
      !validator.isISO8601(value, { strict: true, strictSeparator: true }) ||
      !Number.isFinite(Date.parse(value))) {
    return { message: 'Must be a valid ISO date or timestamp' };
  }
  return { value };
};

const rules = {
  title: trimmedText(3, 100),
  amount: positiveNumber,
  category: oneOf(Expense.schema.path('category').enumValues),
  date: dateRule,
  paymentMethod: oneOf(Expense.schema.path('paymentMethod').enumValues),
  notes: trimmedText(0, 500),
};

const validateExpenseCreate = validateBody(rules, { required: ['title', 'amount', 'category'] });
const validateExpenseUpdate = validateBody(rules);

module.exports = { validateExpenseCreate, validateExpenseUpdate };

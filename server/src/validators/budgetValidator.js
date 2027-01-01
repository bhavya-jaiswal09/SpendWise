const Budget = require('../models/Budget');
const { validateBody, positiveNumber, oneOf } = require('./commonValidator');

const [monthPattern, monthMessage] = Budget.schema.path('month').options.match;
const rules = {
  category: oneOf(Budget.schema.path('category').enumValues),
  month: (value) => typeof value === 'string' && monthPattern.test(value)
    ? { value }
    : { message: monthMessage },
  limit: positiveNumber,
};

const validateBudgetCreate = validateBody(rules, { required: ['category', 'month', 'limit'] });
const validateBudgetUpdate = validateBody(rules);

module.exports = { validateBudgetCreate, validateBudgetUpdate };

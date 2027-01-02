const Budget = require('../models/Budget');
const { isBudgetMonth, monthErrorMessage } = require('../utils/dateUtils');
const { validateBody, positiveMoney, oneOf } = require('./commonValidator');

const rules = {
  category: oneOf(Budget.schema.path('category').enumValues),
  month: (value) => isBudgetMonth(value)
    ? { value }
    : { message: monthErrorMessage },
  limit: positiveMoney,
};

const validateBudgetCreate = validateBody(rules, { required: ['category', 'month', 'limit'] });
const validateBudgetUpdate = validateBody(rules);

module.exports = { validateBudgetCreate, validateBudgetUpdate };

const Expense = require('../models/Expense');
const { parseExpenseDate } = require('../utils/dateUtils');
const { validateBody, trimmedText, positiveMoney, oneOf } = require('./commonValidator');

const dateRule = (input) => {
  const value = parseExpenseDate(input);
  return value ? { value } : { message: 'Must be a valid ISO date or timestamp' };
};

const rules = {
  title: trimmedText(3, 100),
  amount: positiveMoney,
  category: oneOf(Expense.schema.path('category').enumValues),
  date: dateRule,
  paymentMethod: oneOf(Expense.schema.path('paymentMethod').enumValues),
  notes: trimmedText(0, 500),
};

const validateExpenseCreate = validateBody(rules, { required: ['title', 'amount', 'category'] });
const validateExpenseUpdate = validateBody(rules);

module.exports = { validateExpenseCreate, validateExpenseUpdate };

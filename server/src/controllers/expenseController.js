const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const Expense = require('../models/Expense');

/**
 * Create a new expense for the authenticated user.
 */
const createExpense = asyncHandler(async (req, res) => {
  const { title, amount, category, date, paymentMethod, notes } = req.body;

  // Create expense with authenticated user's ID
  const expense = await Expense.create({
    user: req.user.id, // Use authenticated user ID, not from request body
    title,
    amount,
    category,
    date: date ? new Date(date) : new Date(),
    paymentMethod: paymentMethod || 'Cash',
    notes: notes || undefined,
  });

  res.status(201).json({
    success: true,
    message: 'Expense created successfully',
    data: {
      expense,
    },
  });
});

/**
 * Get all expenses for the authenticated user.
 * 
 * Only returns expenses belonging to the current user.
 */
const getAllExpenses = asyncHandler(async (req, res) => {
  const expenses = await Expense.find({ user: req.user.id }).sort({ date: -1 });

  res.status(200).json({
    success: true,
    data: {
      expenses,
      count: expenses.length,
    },
  });
});

/**
 * Get a single expense by ID.
 * 
 * Returns the expense only if it belongs to the authenticated user.
 */
const getExpense = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const expense = await Expense.findById(id);

  // Check if expense exists
  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  // Check ownership: ensure expense belongs to authenticated user
  if (expense.user.toString() !== req.user.id) {
    throw new AppError('You are not authorized to access this expense', 403);
  }

  res.status(200).json({
    success: true,
    data: {
      expense,
    },
  });
});

/**
 * Update an expense.
 * 
 * Only the owner can update the expense.
 * Ownership cannot be changed (user field is preserved).
 */
const updateExpense = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, amount, category, date, paymentMethod, notes } = req.body;

  const expense = await Expense.findById(id);

  // Check if expense exists
  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  // Check ownership
  if (expense.user.toString() !== req.user.id) {
    throw new AppError('You are not authorized to update this expense', 403);
  }

  // Update allowed fields (never allow changing user ownership)
  if (title !== undefined) expense.title = title;
  if (amount !== undefined) expense.amount = amount;
  if (category !== undefined) expense.category = category;
  if (date !== undefined) expense.date = new Date(date);
  if (paymentMethod !== undefined) expense.paymentMethod = paymentMethod;
  if (notes !== undefined) expense.notes = notes;

  await expense.save();

  res.status(200).json({
    success: true,
    message: 'Expense updated successfully',
    data: {
      expense,
    },
  });
});

/**
 * Delete an expense.
 * 
 * Only the owner can delete the expense.
 */
const deleteExpense = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const expense = await Expense.findById(id);

  // Check if expense exists
  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  // Check ownership
  if (expense.user.toString() !== req.user.id) {
    throw new AppError('You are not authorized to delete this expense', 403);
  }

  await Expense.findByIdAndDelete(id);

  res.status(200).json({
    success: true,
    message: 'Expense deleted successfully',
    data: {
      id,
    },
  });
});

module.exports = {
  createExpense,
  getAllExpenses,
  getExpense,
  updateExpense,
  deleteExpense,
};

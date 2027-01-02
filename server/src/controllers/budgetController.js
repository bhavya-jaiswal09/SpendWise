const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const saveOwnedResource = require('../utils/saveOwnedResource');
const { calculateBudgetFigures } = require('../utils/moneyUtils');
const { getUtcMonthBounds } = require('../utils/dateUtils');
const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');

/**
 * Load the individual amounts to avoid a floating-point sum in MongoDB.
 */
const getExpenseAmounts = (userId, category, month) => {
  const { start, nextStart } = getUtcMonthBounds(month);

  return Expense.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        category: category,
        date: {
          $gte: start,
          $lt: nextStart,
        },
      },
    },
    { $project: { _id: 0, amount: 1 } },
  ]).cursor();
};

/**
 * Helper to format budget response with calculations
 */
const formatBudgetResponse = async (budget) => {
  const expenses = getExpenseAmounts(budget.user.toString(), budget.category, budget.month);
  const { amountSpent, remaining, warning } = await calculateBudgetFigures(budget.limit, expenses);

  return {
    _id: budget._id,
    user: budget.user,
    category: budget.category,
    month: budget.month,
    limit: budget.limit,
    amountSpent,
    remaining,
    warning,
    createdAt: budget.createdAt,
    updatedAt: budget.updatedAt,
  };
};

/**
 * Create a new budget
 */
const createBudget = asyncHandler(async (req, res) => {
  const { category, month, limit } = req.body;

  // Check for existing budget with same category/month
  const existing = await Budget.findOne({
    user: req.user.id,
    category,
    month,
  });

  if (existing) {
    throw new AppError('Budget for this category and month already exists', 409);
  }

  // Create budget
  const budget = await Budget.create({
    user: req.user.id,
    category,
    month,
    limit,
  });

  // Format response with calculations
  const formattedBudget = await formatBudgetResponse(budget);

  res.status(201).json({
    success: true,
    message: 'Budget created successfully',
    data: {
      budget: formattedBudget,
    },
  });
});

/**
 * Get all budgets for authenticated user
 */
const getAllBudgets = asyncHandler(async (req, res) => {
  const budgets = await Budget.find({ user: req.user.id }).sort({ month: -1 });

  // Format each budget with calculations
  const formattedBudgets = await Promise.all(
    budgets.map((budget) => formatBudgetResponse(budget))
  );

  res.status(200).json({
    success: true,
    data: {
      budgets: formattedBudgets,
      count: formattedBudgets.length,
    },
  });
});

/**
 * Get single budget
 */
const getBudget = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const budget = await Budget.findOne({ _id: id, user: req.user.id });

  // Check if budget exists
  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  // Format response with calculations
  const formattedBudget = await formatBudgetResponse(budget);

  res.status(200).json({
    success: true,
    data: {
      budget: formattedBudget,
    },
  });
});

/**
 * Update budget
 */
const updateBudget = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { category, month, limit } = req.body;

  const budget = await Budget.findOne({ _id: id, user: req.user.id });

  // Check if budget exists
  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  // Update fields
  if (category !== undefined) budget.category = category;
  if (month !== undefined) budget.month = month;
  if (limit !== undefined) budget.limit = limit;

  await saveOwnedResource(budget, 'Budget not found');

  // Format response with calculations
  const formattedBudget = await formatBudgetResponse(budget);

  res.status(200).json({
    success: true,
    message: 'Budget updated successfully',
    data: {
      budget: formattedBudget,
    },
  });
});

/**
 * Delete budget
 */
const deleteBudget = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const budget = await Budget.findOneAndDelete({ _id: id, user: req.user.id });

  // Check if budget exists
  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Budget deleted successfully',
    data: {
      id,
    },
  });
});

module.exports = {
  createBudget,
  getAllBudgets,
  getBudget,
  updateBudget,
  deleteBudget,
};

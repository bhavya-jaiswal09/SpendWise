const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');

/**
 * Helper function to get amount spent for a budget
 * Uses Mongoose aggregation to sum expenses by category and month
 */
const getAmountSpent = async (userId, category, month) => {
  // Parse month to get date range
  const [year, monthStr] = month.split('-');
  const startDate = new Date(`${year}-${monthStr}-01`);
  
  // Calculate end date (last day of month)
  const endDate = new Date(startDate);
  endDate.setMonth(endDate.getMonth() + 1);
  endDate.setDate(0);
  endDate.setHours(23, 59, 59, 999);

  const result = await Expense.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        category: category,
        date: {
          $gte: startDate,
          $lte: endDate,
        },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
      },
    },
  ]);

  return result.length > 0 ? result[0].total : 0;
};

/**
 * Helper to format budget response with calculations
 */
const formatBudgetResponse = async (budget) => {
  const amountSpent = await getAmountSpent(budget.user.toString(), budget.category, budget.month);
  const remaining = budget.limit - amountSpent;
  const warningThreshold = budget.limit * 0.8;
  const warning = amountSpent >= warningThreshold;

  return {
    _id: budget._id,
    user: budget.user,
    category: budget.category,
    month: budget.month,
    limit: budget.limit,
    amountSpent: Number(amountSpent.toFixed(2)),
    remaining: Number(remaining.toFixed(2)),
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

  const budget = await Budget.findById(id);

  // Check if budget exists
  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  // Check ownership
  if (budget.user.toString() !== req.user.id) {
    throw new AppError('You are not authorized to access this budget', 403);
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

  const budget = await Budget.findById(id);

  // Check if budget exists
  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  // Check ownership
  if (budget.user.toString() !== req.user.id) {
    throw new AppError('You are not authorized to update this budget', 403);
  }

  // Update fields
  if (category !== undefined) budget.category = category;
  if (month !== undefined) budget.month = month;
  if (limit !== undefined) budget.limit = limit;

  await budget.save();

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

  const budget = await Budget.findById(id);

  // Check if budget exists
  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  // Check ownership
  if (budget.user.toString() !== req.user.id) {
    throw new AppError('You are not authorized to delete this budget', 403);
  }

  await Budget.findByIdAndDelete(id);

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

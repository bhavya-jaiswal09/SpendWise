const MINOR_SCALE = 2;
const MAX_MINOR_UNITS = BigInt(Number.MAX_SAFE_INTEGER);

// Interpret the shortest decimal representation of the stored Number.
const readDecimal = (value) => {
  if (!Number.isFinite(value)) throw new RangeError('Must be a finite number');
  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  return { units: BigInt(whole + fraction), scale: fraction.length - Number(exponent) };
};

const atScale = (decimal, scale) => decimal.units * 10n ** BigInt(scale - decimal.scale);

const checkMinorRange = (units) => {
  if (units < -MAX_MINOR_UNITS || units > MAX_MINOR_UNITS) {
    throw new RangeError('Amount exceeds the safe minor-unit range');
  }
};

const toMinorUnits = (value) => {
  const decimal = readDecimal(value);
  if (decimal.scale > MINOR_SCALE) throw new RangeError('Must have at most two decimal places');
  const units = atScale(decimal, MINOR_SCALE);
  checkMinorRange(units);
  return units;
};

const fromMinorUnits = (units) => {
  checkMinorRange(units);
  const value = Number(units) / 100;
  if (toMinorUnits(value) !== units) {
    throw new RangeError('Amount cannot be represented exactly in the numeric API');
  }
  return value;
};

const positiveMoneyError = (value) => {
  try {
    if (toMinorUnits(value) <= 0n) return 'Must be greater than zero';
  } catch (error) {
    if (error instanceof RangeError) return error.message;
    throw error;
  }
};

const roundToMinorUnits = (decimal) => {
  if (decimal.scale <= MINOR_SCALE) return atScale(decimal, MINOR_SCALE);

  // Legacy sub-cent amounts are rounded once at the response boundary, half away from zero.
  const divisor = 10n ** BigInt(decimal.scale - MINOR_SCALE);
  const magnitude = decimal.units < 0n ? -decimal.units : decimal.units;
  const rounded = (magnitude + divisor / 2n) / divisor;
  return decimal.units < 0n ? -rounded : rounded;
};

const calculateBudgetFigures = async (limit, expenses) => {
  const budget = readDecimal(limit);
  let scale = Math.max(MINOR_SCALE, budget.scale);
  let spent = 0n;

  for await (const { amount } of expenses) {
    const expense = readDecimal(amount);
    if (expense.scale > scale) {
      spent = atScale({ units: spent, scale }, expense.scale);
      scale = expense.scale;
    }
    spent += atScale(expense, scale);
  }

  const limitUnits = atScale(budget, scale);
  return {
    amountSpent: fromMinorUnits(roundToMinorUnits({ units: spent, scale })),
    remaining: fromMinorUnits(roundToMinorUnits({ units: limitUnits - spent, scale })),
    // 80% utilization is exactly 4/5 of the limit.
    warning: spent * 5n >= limitUnits * 4n,
  };
};

module.exports = { toMinorUnits, fromMinorUnits, positiveMoneyError, calculateBudgetFigures };

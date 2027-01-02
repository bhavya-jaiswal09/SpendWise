const validator = require('validator');

const monthPattern = /^\d{4}-(?:0[1-9]|1[0-2])$/;
const calendarPattern = /^\d{4}-\d{2}-\d{2}$/;
const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;
const monthErrorMessage = 'Month must be YYYY-MM with a month from 01 to 12';

const isBudgetMonth = (value) =>
  typeof value === 'string' && value.length === 7 && monthPattern.test(value);

const parseCalendarDate = (value) => {
  if (typeof value !== 'string' || !calendarPattern.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
};

const parseExpenseDate = (value) => {
  if (typeof value !== 'string') return null;
  if (value.length === 10) return parseCalendarDate(value);

  const match = timestampPattern.exec(value);
  // Validate the calendar part separately. Validator.js strict date parsing
  // can lose leading zeros in years below 100.
  if (!match || !parseCalendarDate(value.slice(0, 10)) ||
      !validator.isISO8601(value, { strictSeparator: true })) return null;

  const date = new Date(match[1] ? value : `${value}Z`);
  return Number.isFinite(date.getTime()) ? date : null;
};

const getUtcMonthBounds = (month) => {
  if (!isBudgetMonth(month)) throw new RangeError(monthErrorMessage);

  const start = parseCalendarDate(`${month}-01`);
  const nextStart = new Date(start);
  nextStart.setUTCMonth(nextStart.getUTCMonth() + 1);
  return { start, nextStart };
};

module.exports = { isBudgetMonth, monthErrorMessage, parseCalendarDate, parseExpenseDate, getUtcMonthBounds };

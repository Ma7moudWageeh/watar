'use strict';
const { canDeleteExpense } = require('../domain/permissions');

function getDateRangeCondition(timeframe) {
  const today = new Date().toISOString().split('T')[0];
  if (timeframe === 'today') {
    return { condition: 'date(expense_date) = ?', params: [today] };
  } else if (timeframe === 'week') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const weekAgo = d.toISOString().split('T')[0];
    return { condition: 'date(expense_date) >= ?', params: [weekAgo] };
  } else if (timeframe === 'month') {
    const monthStart = today.substring(0, 7) + '-01';
    return { condition: 'date(expense_date) >= ?', params: [monthStart] };
  }
  return { condition: '1=1', params: [] };
}

function createExpensesService(deps) {
  const { repos } = deps;

  async function getAll({ timeframe = 'all' } = {}) {
    try {
      const { condition, params } = getDateRangeCondition(timeframe);
      const expenses = repos.expenses.getAll(condition, params);
      return { success: true, expenses };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function create({ title, amount, category, description, notes, expense_date }) {
    try {
      const date = expense_date || new Date().toISOString().split('T')[0];
      const desc = notes || description || null;

      const info = repos.expenses.create(
        title,
        parseFloat(amount),
        category || 'Miscellaneous',
        desc,
        date
      );

      return { success: true, id: info.lastInsertRowid };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function deleteExpense({ id, userRole }) {
    try {
      if (!canDeleteExpense(userRole)) {
        return { error: 'Unauthorized: Only owners can delete expenses.' };
      }

      repos.expenses.delete(id);
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    getAll,
    create,
    delete: deleteExpense
  };
}

module.exports = { createExpensesService, getDateRangeCondition };

const { ipcMain } = require('electron');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

function getDateRangeCondition(timeframe) {
  const today = new Date().toISOString().split('T')[0];
  if (timeframe === 'today') {
    return { condition: "date(expense_date) = ?", params: [today] };
  } else if (timeframe === 'week') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const weekAgo = d.toISOString().split('T')[0];
    return { condition: "date(expense_date) >= ?", params: [weekAgo] };
  } else if (timeframe === 'month') {
    const monthStart = today.substring(0, 7) + '-01';
    return { condition: "date(expense_date) >= ?", params: [monthStart] };
  }
  return { condition: "1=1", params: [] };
}

ipcMain.handle('expenses:getAll', async (event, { timeframe = 'all' } = {}) => {
  return getContainer().services.expenses.getAll({ timeframe });
});

ipcMain.handle('expenses:create', async (event, { title, amount, category, description, notes, expense_date }) => {
  return getContainer().services.expenses.create({ title, amount, category, description, notes, expense_date });
});

ipcMain.handle('expenses:delete', async (event, { id, userRole }) => {
  try {
    if (userRole !== 'owner') {
      return { error: 'Unauthorized: Only owners can delete expenses.' };
    }

    db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
    return { success: true };
  } catch (err) {
    return { error: err.message };
  }
});

const { ipcMain } = require('electron');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

function getDateRangeCondition(timeframe) {
  const today = new Date().toISOString().split('T')[0];
  if (timeframe === 'today') {
    return { condition: "date(p.paid_at) = ?", params: [today] };
  } else if (timeframe === 'week') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const weekAgo = d.toISOString().split('T')[0];
    return { condition: "date(p.paid_at) >= ?", params: [weekAgo] };
  } else if (timeframe === 'month') {
    const monthStart = today.substring(0, 7) + '-01';
    return { condition: "date(p.paid_at) >= ?", params: [monthStart] };
  }
  return { condition: "1=1", params: [] };
}

ipcMain.handle('payments:getAll', async (event, { timeframe = 'all' } = {}) => {
  return getContainer().services.payments.getAll({ timeframe });
});

ipcMain.handle('payments:getByClient', async (event, { client_id }) => {
  return getContainer().services.payments.getByClient({ client_id });
});

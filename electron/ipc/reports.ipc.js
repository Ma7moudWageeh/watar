const { ipcMain } = require('electron');
const db = require('../db');
const { getContainer } = require('../bootstrap/container');

function getDateConditions(timeframe, customMonth) {
  const today = new Date().toISOString().split('T')[0];
  if (timeframe === 'today') {
    return {
      payCond: "date(paid_at) = ?",
      expCond: "date(expense_date) = ?",
      params: [today]
    };
  } else if (timeframe === 'week') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const weekAgo = d.toISOString().split('T')[0];
    return {
      payCond: "date(paid_at) >= ?",
      expCond: "date(expense_date) >= ?",
      params: [weekAgo]
    };
  } else if (timeframe === 'custom_month' && customMonth) {
    return {
      payCond: "strftime('%Y-%m', paid_at) = ?",
      expCond: "strftime('%Y-%m', expense_date) = ?",
      params: [customMonth]
    };
  } else if (timeframe === 'month') {
    const monthStart = today.substring(0, 7) + '-01';
    return {
      payCond: "date(paid_at) >= ?",
      expCond: "date(expense_date) >= ?",
      params: [monthStart]
    };
  }
  return {
    payCond: "1=1",
    expCond: "1=1",
    params: []
  };
}

ipcMain.handle('reports:getSummary', async (event, { timeframe = 'month', customMonth } = {}) => {
  return getContainer().services.reports.getSummary({ timeframe, customMonth });
});

ipcMain.handle('reports:getDashboardMetrics', async (event, { timeframe = 'month', customMonth } = {}) => {
  return getContainer().services.reports.getDashboardMetrics({ timeframe, customMonth });
});

ipcMain.handle('reports:getClientDistribution', async () => {
  return getContainer().services.reports.getClientDistribution();
});

ipcMain.handle('reports:getHistoricalMonthlyData', async (event, { selectedMonth } = {}) => {
  return getContainer().services.reports.getHistoricalMonthlyData({ selectedMonth });
});

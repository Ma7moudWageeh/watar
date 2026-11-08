const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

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

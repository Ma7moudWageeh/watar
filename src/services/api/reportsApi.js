export const reportsApi = {
  getSummary: (...args) => window.electronAPI.reports.getSummary(...args),
  getDashboardMetrics: (...args) => window.electronAPI.reports.getDashboardMetrics(...args),
  getClientDistribution: (...args) => window.electronAPI.reports.getClientDistribution(...args),
  getHistoricalMonthlyData: (...args) => window.electronAPI.reports.getHistoricalMonthlyData(...args),
};

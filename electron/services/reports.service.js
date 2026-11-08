'use strict';

const { withTransaction } = require('../core/db/transaction');

function getDateConditions(timeframe, customMonth, referenceDate) {
  const dRef = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  const today = dRef.toISOString().split('T')[0];
  if (timeframe === 'today') {
    return {
      payCond: "date(paid_at) = ?",
      expCond: "date(expense_date) = ?",
      params: [today]
    };
  } else if (timeframe === 'week') {
    const d = new Date(dRef.getTime());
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

function createReportsService(deps) {
  const { db, repos, clock } = deps;

  async function getSummary({ timeframe = 'month', customMonth } = {}) {
    try {
      const now = clock ? clock.now() : new Date();
      const { payCond, expCond, params } = getDateConditions(timeframe, customMonth, now);

      const revenueRow = repos.reports.getRevenue(payCond, params);
      const expenseRow = repos.reports.getExpenses(expCond, params);

      const revenue = revenueRow.total;
      const expenses = expenseRow.total;
      const netProfit = revenue - expenses;

      return {
        success: true,
        summary: {
          timeframe,
          revenue,
          expenses,
          netProfit
        }
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getDashboardMetrics({ timeframe = 'month', customMonth } = {}) {
    try {
      repos.reports.expireOverdueActive();
      const now = clock ? clock.now() : new Date();
      const today = now.toISOString().split('T')[0];
      const monthStart = today.substring(0, 7) + '-01';

      // Total Active Members
      db.syncAllSubscriptionStatuses(db);
      const activeSubCountRow = repos.reports.countActiveMembers();

      // Total Frozen Members
      const frozenSubCountRow = repos.reports.countFrozenMembers();
      repos.reports.countExpiredRecent();

      // Today's Revenue
      const todayRevenueRow = repos.reports.getTodayRevenue(today);

      // Monthly Revenue
      const monthRevenueRow = repos.reports.getMonthRevenue(monthStart);

      // Expiring Soon (7 Days)
      const expiringCountRow = repos.reports.countExpiringSoon7Days();

      // Package Popularity
      const packageStats = repos.reports.getPackageStats();

      return {
        success: true,
        metrics: {
          activeMembers: activeSubCountRow.count,
          frozenMembers: frozenSubCountRow.count,
          todayRevenue: todayRevenueRow.total,
          monthRevenue: monthRevenueRow.total,
          expiringSoon: expiringCountRow.count,
          packageStats
        }
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getClientDistribution() {
    try {
      const totalClientsRow = repos.reports.countTotalClients();
      const totalClients = totalClientsRow.count || 1; // avoid divide by zero

      const activeRow = repos.reports.countActiveSubscriptions();
      const frozenRow = repos.reports.countFrozenSubscriptions();
      const expiredRow = repos.reports.countExpiredSubscriptions();

      const activeCount = activeRow.count;
      const frozenCount = frozenRow.count;
      const expiredCount = expiredRow.count;
      const inactiveCount = Math.max(0, totalClients - (activeCount + frozenCount));

      return {
        success: true,
        distribution: {
          totalClients,
          active: { count: activeCount, percentage: ((activeCount / totalClients) * 100).toFixed(1) },
          frozen: { count: frozenCount, percentage: ((frozenCount / totalClients) * 100).toFixed(1) },
          expired: { count: expiredCount, percentage: ((expiredCount / totalClients) * 100).toFixed(1) },
          inactive: { count: inactiveCount, percentage: ((inactiveCount / totalClients) * 100).toFixed(1) }
        }
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getHistoricalMonthlyData({ selectedMonth } = {}) {
    try {
      const data = withTransaction(db, () => {
        // Find the earliest date
        const earliestRow = repos.reports.getEarliestDate();

        let firstDate = earliestRow.first_date;
        const now = clock ? clock.now() : new Date();
        if (!firstDate) {
          firstDate = now.toISOString().split('T')[0];
        }

        const firstMonthStr = firstDate.substring(0, 7);
        const currentMonthStr = now.toISOString().substring(0, 7);

        // Generate continuous months array
        let months = [];
        let [year, month] = firstMonthStr.split('-').map(Number);
        const [endYear, endMonth] = currentMonthStr.split('-').map(Number);

        while (year < endYear || (year === endYear && month <= endMonth)) {
          months.push(`${year}-` + month.toString().padStart(2, '0'));
          month++;
          if (month > 12) {
            month = 1;
            year++;
          }
        }

        if (selectedMonth) {
          if (!months.includes(selectedMonth)) months = [selectedMonth];
          else months = [selectedMonth];
        }

        const results = [];

        for (const m of months) {
          const totalIncome = repos.reports.getMonthlyIncome(m).total;
          const totalExpenses = repos.reports.getMonthlyExpenses(m).total;
          const subscriptionCount = repos.reports.getMonthlySubscriptionCount(m).count;

          let incomeItems = [];
          let expenseItems = [];

          if (selectedMonth) {
            incomeItems = repos.reports.getMonthlyIncomeItems(m);
            expenseItems = repos.reports.getMonthlyExpenseItems(m);
          }

          results.push({
            month: m,
            totalIncome,
            totalExpenses,
            netProfit: totalIncome - totalExpenses,
            subscriptionCount,
            incomeItems,
            expenseItems
          });
        }

        return results;
      });

      return { success: true, data };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    getSummary,
    getDashboardMetrics,
    getClientDistribution,
    getHistoricalMonthlyData
  };
}

module.exports = { createReportsService, getDateConditions };

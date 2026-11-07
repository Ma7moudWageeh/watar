'use strict';

function getDateRangeCondition(timeframe) {
  const today = new Date().toISOString().split('T')[0];
  if (timeframe === 'today') {
    return { condition: 'date(p.paid_at) = ?', params: [today] };
  } else if (timeframe === 'week') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const weekAgo = d.toISOString().split('T')[0];
    return { condition: 'date(p.paid_at) >= ?', params: [weekAgo] };
  } else if (timeframe === 'month') {
    const monthStart = today.substring(0, 7) + '-01';
    return { condition: 'date(p.paid_at) >= ?', params: [monthStart] };
  }
  return { condition: '1=1', params: [] };
}

function createPaymentsService(deps) {
  const { repos } = deps;

  async function getAll({ timeframe = 'all' } = {}) {
    try {
      const { condition, params } = getDateRangeCondition(timeframe);
      const payments = repos.payments.getAll(condition, params);
      return { success: true, payments };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getByClient({ client_id } = {}) {
    try {
      const payments = repos.payments.getByClient(client_id);
      return { success: true, payments };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    getAll,
    getByClient
  };
}

module.exports = { createPaymentsService, getDateRangeCondition };

'use strict';

const alertRules = require('../domain/alertRules');

function createAlertsService(deps) {
  const { db, repos, clock } = deps;

  function getAllAlertsData() {
    db.syncAllSubscriptionStatuses(db);
    const now = clock ? clock.now() : new Date();
    const today = alertRules.getIsoDate(now);
    const { mmdd, likeMmdd, likeDdmm } = alertRules.getBirthdayPatterns(now);

    const expiringSoon = repos.alerts.findExpiringSoonAlerts(today);
    const expiredToday = repos.alerts.findExpiredTodayAlerts(today);
    const birthdays = repos.alerts.findBirthdayAlerts(mmdd, likeMmdd, likeDdmm);

    return {
      success: true,
      expiring_soon: expiringSoon,
      expired_today: expiredToday,
      birthdays: birthdays,
    };
  }

  async function getExpiringSoon() {
    try {
      db.syncAllSubscriptionStatuses(db);
      const now = clock ? clock.now() : new Date();
      const today = alertRules.getIsoDate(now);
      const subscriptions = repos.alerts.findExpiringSoon(today);
      return { success: true, subscriptions };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getExpired({ days = 30 } = {}) {
    try {
      db.syncAllSubscriptionStatuses(db);
      const now = clock ? clock.now() : new Date();
      const { today, pastDate } = alertRules.getExpiredWindow(now, days);
      const subscriptions = repos.alerts.findExpired(today, pastDate);
      return { success: true, subscriptions };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getCounts() {
    try {
      db.syncAllSubscriptionStatuses(db);
      const now = clock ? clock.now() : new Date();
      const today = alertRules.getIsoDate(now);
      const { mmdd, likeMmdd, likeDdmm } = alertRules.getBirthdayPatterns(now);

      const expiringCountRow = repos.alerts.countExpiringSoon(today);
      const expiredTodayCountRow = repos.alerts.countExpiredToday(today);
      const birthdayCountRow = repos.alerts.countBirthdays(mmdd, likeMmdd, likeDdmm);

      const expiringCount = expiringCountRow ? expiringCountRow.count : 0;
      const expiredTodayCount = expiredTodayCountRow ? expiredTodayCountRow.count : 0;
      const birthdayCount = birthdayCountRow ? birthdayCountRow.count : 0;

      return {
        success: true,
        expiring_soon_count: expiringCount,
        expired_today_count: expiredTodayCount,
        birthday_count: birthdayCount,
        total_alerts: expiringCount + expiredTodayCount + birthdayCount
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getAll() {
    try {
      return getAllAlertsData();
    } catch (err) {
      return { error: err.message };
    }
  }

  async function notificationsGetAll() {
    try {
      return getAllAlertsData();
    } catch (err) {
      return { error: err.message };
    }
  }

  async function notificationsGetTodayBirthdays() {
    try {
      const now = clock ? clock.now() : new Date();
      const { mmdd, likeMmdd, likeDdmm } = alertRules.getBirthdayPatterns(now);
      const rows = repos.alerts.findTodayBirthdays(mmdd, likeMmdd, likeDdmm);
      return { success: true, birthdays: rows };
    } catch (err) {
      console.error('Failed to get birthdays:', err);
      return { success: false, birthdays: [] };
    }
  }

  return {
    getExpiringSoon,
    getExpired,
    getCounts,
    getAll,
    notificationsGetAll,
    notificationsGetTodayBirthdays
  };
}

module.exports = { createAlertsService };

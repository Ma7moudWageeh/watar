import { useState, useEffect, useCallback } from 'react';
import {
  reportsApi,
  alertsApi,
  paymentsApi,
  packagesApi,
  clientsApi
} from '../../../services/api';
import { isClientBirthdayToday } from '../../../utils/dateFormat';
import { calculateDebtsSummary } from '../utils/dashboardMetrics';

export function useDashboardData(isOwner) {
  const [metrics, setMetrics] = useState({
    activeMembers: 0,
    frozenMembers: 0,
    todayRevenue: 0,
    monthRevenue: 0,
    expiringSoon: 0
  });
  const [counts, setCounts] = useState({ expiring_soon_count: 0, total_alerts: 0 });
  const [expiringList, setExpiringList] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [packages, setPackages] = useState([]);
  const [debtsCount, setDebtsCount] = useState(0);
  const [debtsTotal, setDebtsTotal] = useState(0);
  const [todayBirthdays, setTodayBirthdays] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    const [metricsRes, countsRes, expiringRes, payRes, pkgRes, clientsRes, bdayRes] = await Promise.all([
      reportsApi.getDashboardMetrics(),
      alertsApi.getCounts(),
      alertsApi.getExpiringSoon(),
      isOwner ? paymentsApi.getAll() : Promise.resolve({ success: true, payments: [] }),
      packagesApi.getAll(),
      clientsApi?.getAll?.() || { success: false },
      clientsApi?.getTodayBirthdays ? clientsApi.getTodayBirthdays() : { success: false }
    ]);

    if (metricsRes?.success) {
      if (isOwner) {
        setMetrics(metricsRes.metrics);
      } else {
        setMetrics({
          ...metricsRes.metrics,
          todayRevenue: 0,
          monthRevenue: 0
        });
      }
    }
    if (countsRes?.success) setCounts(countsRes);
    if (expiringRes?.success) setExpiringList(expiringRes.subscriptions);
    if (isOwner && payRes?.success) {
      setRecentPayments(payRes.payments.slice(0, 6));
    } else {
      setRecentPayments([]);
    }
    if (pkgRes?.success) setPackages(pkgRes.packages.filter((p) => p.is_active === 1));

    const { debtsCount: calculatedDebtsCount, debtsTotal: calculatedDebtsTotal } = calculateDebtsSummary(clientsRes, isOwner);
    setDebtsCount(calculatedDebtsCount);
    setDebtsTotal(calculatedDebtsTotal);

    if (bdayRes?.success && Array.isArray(bdayRes.birthdays)) {
      setTodayBirthdays(bdayRes.birthdays);
    } else {
      const allClients = Array.isArray(clientsRes) ? clientsRes : (clientsRes?.clients || []);
      const bdays = allClients.filter((c) => isClientBirthdayToday(c));
      setTodayBirthdays(bdays);
    }

    setLoading(false);
  }, [isOwner]);

  useEffect(() => {
    fetchDashboardData();

    const onRefresh = () => fetchDashboardData();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchDashboardData();
    };

    window.addEventListener('dashboard-refresh', onRefresh);
    window.addEventListener('focus', onRefresh);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('dashboard-refresh', onRefresh);
      window.removeEventListener('focus', onRefresh);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchDashboardData]);

  return {
    metrics,
    counts,
    expiringList,
    recentPayments,
    packages,
    debtsCount,
    debtsTotal,
    todayBirthdays,
    loading,
    refresh: fetchDashboardData
  };
}

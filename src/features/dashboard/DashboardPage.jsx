import React, { useState, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { subscriptionsApi, printApi, bodyProgressApi } from '../../services/api';
import { getTodayStr } from '../../utils/dateFormat';
import { useDashboardData } from './hooks/useDashboardData';
import { useScrollRestoration } from '../../hooks/useScrollRestoration';
import { filterValidExpiringClients } from './utils/dashboardMetrics';

import QuickCheckIn from './components/QuickCheckIn';
import MetricCards from './components/MetricCards';
import ExpiringTable from './components/ExpiringTable';
import { RevenueWidget, TodayRevenueBadge } from './components/RevenueWidget';
import RenewModal from './components/RenewModal';

export const DashboardPage = () => {
  const { user } = useContext(AuthContext);
  const { t } = useLanguage();
  const isOwner = user?.role?.toLowerCase() === 'owner';

  const {
    metrics,
    expiringList,
    recentPayments,
    packages,
    debtsCount,
    debtsTotal,
    todayBirthdays,
    loading,
    refresh
  } = useDashboardData(isOwner);

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [renewClient, setRenewClient] = useState(null);

  const { handleNavigateToClient } = useScrollRestoration({ loading });

  const handleRenewSubmit = async ({
    payload,
    shouldPrint,
    clientInfo,
    pkgTitle,
    planPrice,
    paidAmount,
    remainingAmount,
    currentWeight
  }) => {
    const result = await subscriptionsApi.renew(payload);

    if (result.error) {
      return result.error;
    }

    if (currentWeight !== null && currentWeight !== undefined && Number(currentWeight) > 0) {
      await bodyProgressApi.add({
        client_id: payload.client_id,
        weight_kg: Number(currentWeight),
        recorded_at: getTodayStr(),
        notes: 'Recorded on renewal',
      });
    }

    setRenewClient(null);
    await refresh();

    if (shouldPrint) {
      printApi.receipt({
        payment_id: result.subscription_id || 'RENEWAL',
        client_name: clientInfo.client_name,
        client_code: clientInfo.client_code,
        package_name: pkgTitle,
        amount: paidAmount,
        price: planPrice,
        planPrice,
        paid_amount: paidAmount,
        paidAmount,
        remaining_amount: remainingAmount,
        remainingAmount,
        payment_date: payload.start_date,
        start_date: result.start_date || payload.start_date,
        end_date: result.end_date || '',
      });
    }

    return null;
  };

  const validExpiringClients = filterValidExpiringClients(expiringList);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="border-s-[3px] border-[#CCFF00] ps-4">
          <h1 className="text-3xl font-extrabold text-white uppercase tracking-wider">{t('dashboard.title')}</h1>
          <p className="text-[#868989] mt-1 uppercase tracking-widest text-xs font-bold">
            {t('dashboard.welcomeBack', { name: user?.fullName || t('dashboard.operatorFallback') })}
          </p>
        </div>
        <TodayRevenueBadge isOwner={isOwner} todayRevenue={metrics.todayRevenue} />
      </div>

      <MetricCards
        isOwner={isOwner}
        metrics={metrics}
        debtsCount={debtsCount}
        debtsTotal={debtsTotal}
        todayBirthdays={todayBirthdays}
      />

      <div className={`grid grid-cols-1 ${isOwner ? 'lg:grid-cols-3' : ''} gap-6`}>
        <ExpiringTable
          isOwner={isOwner}
          loading={loading}
          expiringClients={validExpiringClients}
          onNavigateToClient={handleNavigateToClient}
          onOpenRenewModal={(sub) => setRenewClient(sub)}
        />

        <RevenueWidget
          isOwner={isOwner}
          recentPayments={recentPayments}
          onNavigateToClient={handleNavigateToClient}
        />
      </div>

      <QuickCheckIn isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />

      <RenewModal
        renewClient={renewClient}
        onClose={() => setRenewClient(null)}
        packages={packages}
        onSubmit={handleRenewSubmit}
      />
    </div>
  );
};

export default DashboardPage;

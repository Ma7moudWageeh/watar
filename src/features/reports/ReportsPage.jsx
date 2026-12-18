import React, { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import HistoricalArchive from '../../components/HistoricalArchive';
import { useReports } from './hooks/useReports';
import { AccessRestricted } from './components/AccessRestricted';
import { ReportsHeader } from './components/ReportsHeader';
import { TimeframeSelector } from './components/TimeframeSelector';
import { FinancialSummaryCards } from './components/FinancialSummaryCards';
import { MembershipDistributionCard } from './components/MembershipDistributionCard';
import { PackagePerformanceCard } from './components/PackagePerformanceCard';
import { PaymentsLedgerTable } from './components/PaymentsLedgerTable';
import { ExpensesLogTable } from './components/ExpensesLogTable';
import { LogExpenseModal } from './components/LogExpenseModal';

const ReportsPage = () => {
  const { user } = useContext(AuthContext);
  const { t } = useLanguage();
  const isOwner = user?.role?.toLowerCase() === 'owner';

  const reportsHook = useReports({ user, isOwner });

  if (!isOwner) {
    return <AccessRestricted />;
  }

  return (
    <div className="space-y-6">
      <ReportsHeader onOpenExpenseModal={() => reportsHook.setIsExpenseModalOpen(true)} />
      <TimeframeSelector timeframe={reportsHook.timeframe} onSelectTimeframe={reportsHook.setTimeframe} />

      {reportsHook.timeframe === 'historical' ? (
        <HistoricalArchive />
      ) : (
        <>
          <FinancialSummaryCards summary={reportsHook.summary} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <MembershipDistributionCard distribution={reportsHook.distribution} />
            <PackagePerformanceCard metrics={reportsHook.metrics} />
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-[#2a2c2c] bg-brand-panel px-6 py-4 flex gap-6">
              <button
                onClick={() => reportsHook.setActiveTab('payments')}
                className={`font-semibold text-base transition-colors pb-1 border-b-2 watar-numeric ${
                  reportsHook.activeTab === 'payments'
                    ? 'text-brand-accent border-brand-accent'
                    : 'text-slate-400 border-transparent hover:text-slate-200'
                }`}
              >
                {t('reports.tabs.paymentsLedger', { count: reportsHook.payments.length })}
              </button>
              <button
                onClick={() => reportsHook.setActiveTab('expenses')}
                className={`font-semibold text-base transition-colors pb-1 border-b-2 watar-numeric ${
                  reportsHook.activeTab === 'expenses'
                    ? 'text-brand-accent border-brand-accent'
                    : 'text-slate-400 border-transparent hover:text-slate-200'
                }`}
              >
                {t('reports.tabs.expensesLog', { count: reportsHook.expenses.length })}
              </button>
            </div>

            {reportsHook.loading ? (
              <div className="p-8 text-center text-slate-400">{t('reports.tabs.loadingRecords')}</div>
            ) : reportsHook.activeTab === 'payments' ? (
              <PaymentsLedgerTable
                payments={reportsHook.payments}
                onPrintReceipt={reportsHook.handlePrintReceipt}
              />
            ) : (
              <ExpensesLogTable
                expenses={reportsHook.expenses}
                onExpenseDelete={reportsHook.handleExpenseDelete}
              />
            )}
          </div>
        </>
      )}

      <LogExpenseModal
        isOpen={reportsHook.isExpenseModalOpen}
        expenseFormData={reportsHook.expenseFormData}
        setExpenseFormData={reportsHook.setExpenseFormData}
        expenseError={reportsHook.expenseError}
        categories={reportsHook.categories}
        onClose={() => reportsHook.setIsExpenseModalOpen(false)}
        onSubmit={reportsHook.handleExpenseSubmit}
      />
    </div>
  );
};

export default ReportsPage;

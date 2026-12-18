import React from 'react';
import { Users, Activity, Snowflake, AlertCircle, DollarSign, Cake } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

/**
 * Filter tabs displaying client status KPI metrics.
 * Reception Shield invariant:
 * - ACTIVE tab is omitted when isOwner is false (grid switches between lg:grid-cols-6 and lg:grid-cols-5).
 * - Total debt EGP sum is masked for reception (shown only if canViewFinancials && totalDebt > 0).
 */
export function KpiFilterTabs({
  isOwner = false,
  canViewFinancials = false,
  activeTab = 'ALL',
  setActiveTab = () => {},
  totalCount = 0,
  activeCount = 0,
  frozenCount = 0,
  expiredCount = 0,
  debtCount = 0,
  totalDebt = 0,
  birthdaysCount = 0,
}) {
  const { t } = useLanguage();

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 ${isOwner ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-4 mb-6`}>
      <div
        onClick={() => setActiveTab('ALL')}
        className={`card p-5 cursor-pointer transition-colors ${activeTab === 'ALL' ? 'border-2 border-[#CCFF00] bg-[#202222]' : 'bg-[#161717] border-[#2A2C2C] hover:border-[#363939]'}`}
      >
        <div className="flex justify-between items-start">
          <p className="text-xs font-bold uppercase tracking-widest text-[#868989]">{t('clients.tabs.all')}</p>
          <Users className="w-4 h-4 text-[#868989]" strokeWidth={2} />
        </div>
        <h3 className="text-3xl font-extrabold text-white mt-2 watar-numeric">{totalCount}</h3>
      </div>

      {/* Active Metric Card - Owner Only */}
      {isOwner && (
        <div
          onClick={() => setActiveTab('ACTIVE')}
          className={`card p-5 cursor-pointer transition-colors ${activeTab === 'ACTIVE' ? 'border-2 border-[#CCFF00] bg-[#202222]' : 'bg-[#161717] border-[#2A2C2C] hover:border-[#10B981]/60'}`}
        >
          <div className="flex justify-between items-start">
            <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'ACTIVE' ? 'text-[#10B981]' : 'text-[#868989]'}`}>
              {t('clients.tabs.active')}
            </p>
            <Activity className={`w-4 h-4 ${activeTab === 'ACTIVE' ? 'text-[#10B981]' : 'text-[#868989]'}`} strokeWidth={2} />
          </div>
          <h3 className="text-3xl font-extrabold mt-2 text-[#10B981] watar-numeric">{activeCount}</h3>
        </div>
      )}

      <div
        onClick={() => setActiveTab('FROZEN')}
        className={`card p-5 cursor-pointer transition-colors ${activeTab === 'FROZEN' ? 'border-2 border-[#CCFF00] bg-[#202222]' : 'bg-[#161717] border-[#2A2C2C] hover:border-[#38BDF8]/60'}`}
      >
        <div className="flex justify-between items-start">
          <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'FROZEN' ? 'text-[#38BDF8]' : 'text-[#868989]'}`}>
            {t('clients.tabs.frozen')}
          </p>
          <Snowflake className={`w-4 h-4 ${activeTab === 'FROZEN' ? 'text-[#38BDF8]' : 'text-[#868989]'}`} strokeWidth={2} />
        </div>
        <h3 className="text-3xl font-extrabold mt-2 text-[#38BDF8] watar-numeric">{frozenCount}</h3>
      </div>

      <div
        onClick={() => setActiveTab('EXPIRED')}
        className={`card p-5 cursor-pointer transition-colors ${activeTab === 'EXPIRED' ? 'border-2 border-[#CCFF00] bg-[#202222]' : 'bg-[#161717] border-[#2A2C2C] hover:border-[#F43F5E]/60'}`}
      >
        <div className="flex justify-between items-start">
          <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'EXPIRED' ? 'text-[#F43F5E]' : 'text-[#868989]'}`}>
            {t('clients.tabs.expired')}
          </p>
          <AlertCircle className={`w-4 h-4 ${activeTab === 'EXPIRED' ? 'text-[#F43F5E]' : 'text-[#868989]'}`} strokeWidth={2} />
        </div>
        <h3 className="text-3xl font-extrabold mt-2 text-[#F43F5E] watar-numeric">{expiredCount}</h3>
      </div>

      <div
        onClick={() => setActiveTab('DEBT')}
        className={`card p-5 cursor-pointer transition-colors ${activeTab === 'DEBT' ? 'border-2 border-[#CCFF00] bg-[#202222]' : 'bg-[#161717] border-[#2A2C2C] hover:border-[#F97316]/60'}`}
      >
        <div className="flex justify-between items-start">
          <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'DEBT' ? 'text-[#F97316]' : 'text-[#868989]'}`}>
            {t('clients.tabs.withDebt')}
          </p>
          <DollarSign className={`w-4 h-4 ${activeTab === 'DEBT' ? 'text-[#F97316]' : 'text-[#868989]'}`} strokeWidth={2} />
        </div>
        <h3 className="text-3xl font-extrabold mt-2 text-[#F97316] watar-numeric">{debtCount}</h3>
        {canViewFinancials && totalDebt > 0 && (
          <p className="text-[10px] text-[#F97316]/80 mt-1 font-mono font-bold watar-numeric">
            {t('clients.tabs.debtTotal', { total: totalDebt.toLocaleString() })}
          </p>
        )}
      </div>

      <div
        onClick={() => setActiveTab('BIRTHDAYS')}
        className={`card p-5 cursor-pointer transition-colors ${activeTab === 'BIRTHDAYS' ? 'border-2 border-[#CCFF00] bg-[#202222]' : 'bg-[#161717] border-[#2A2C2C] hover:border-[#FACC15]/60'}`}
      >
        <div className="flex justify-between items-start">
          <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'BIRTHDAYS' ? 'text-[#FACC15]' : 'text-[#868989]'}`}>
            {t('clients.tabs.birthdays')}
          </p>
          <Cake className={`w-4 h-4 ${activeTab === 'BIRTHDAYS' ? 'text-[#FACC15]' : 'text-[#868989]'}`} strokeWidth={2} />
        </div>
        <h3 className="text-3xl font-extrabold mt-2 text-[#FACC15] watar-numeric">{birthdaysCount}</h3>
      </div>
    </div>
  );
}

export default KpiFilterTabs;

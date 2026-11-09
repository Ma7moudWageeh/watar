import React from 'react';
import { Users, Activity, Snowflake, AlertCircle, Cake } from 'lucide-react';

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
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 ${isOwner ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-4 mb-6`}>
      <div 
        onClick={() => setActiveTab('ALL')}
        className={`card p-5 bg-[#161717] border ${activeTab === 'ALL' ? 'border-slate-400 bg-[#242626]' : 'border-[#2a2c2c] hover:border-slate-600'} cursor-pointer transition-colors`}
      >
        <div className="flex justify-between items-start">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">All Clients</p>
          <Users className="w-4 h-4 text-slate-500" />
        </div>
        <h3 className="text-3xl font-black font-display text-white mt-2">{totalCount}</h3>
      </div>

      {/* Active Metric Card — Owner Only */}
      {isOwner && (
        <div 
          onClick={() => setActiveTab('ACTIVE')}
          className={`card p-5 bg-[#161717] border ${activeTab === 'ACTIVE' ? 'border-emerald-500 bg-emerald-500/10' : 'border-[#2a2c2c] hover:border-emerald-500/50'} cursor-pointer transition-colors`}
        >
          <div className="flex justify-between items-start">
            <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-400'}`}>Active</p>
            <Activity className={`w-4 h-4 ${activeTab === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-500'}`} />
          </div>
          <h3 className={`text-3xl font-black font-display mt-2 ${activeTab === 'ACTIVE' ? 'text-emerald-400' : 'text-[#CCFF00]'}`}>
            {activeCount}
          </h3>
        </div>
      )}

      <div 
        onClick={() => setActiveTab('FROZEN')}
        className={`card p-5 bg-[#161717] border ${activeTab === 'FROZEN' ? 'border-cyan-500 bg-cyan-500/10' : 'border-[#2a2c2c] hover:border-cyan-500/50'} cursor-pointer transition-colors`}
      >
        <div className="flex justify-between items-start">
          <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'FROZEN' ? 'text-cyan-400' : 'text-slate-400'}`}>Frozen</p>
          <Snowflake className={`w-4 h-4 ${activeTab === 'FROZEN' ? 'text-cyan-400' : 'text-slate-500'}`} />
        </div>
        <h3 className="text-3xl font-black font-display mt-2 text-cyan-400">
          {frozenCount}
        </h3>
      </div>

      <div 
        onClick={() => setActiveTab('EXPIRED')}
        className={`card p-5 bg-[#161717] border ${activeTab === 'EXPIRED' ? 'border-red-500 bg-red-500/10' : 'border-[#2a2c2c] hover:border-red-500/50'} cursor-pointer transition-colors`}
      >
        <div className="flex justify-between items-start">
          <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'EXPIRED' ? 'text-red-400' : 'text-slate-400'}`}>Expired</p>
          <AlertCircle className={`w-4 h-4 ${activeTab === 'EXPIRED' ? 'text-red-400' : 'text-slate-500'}`} />
        </div>
        <h3 className={`text-3xl font-black font-display mt-2 ${activeTab === 'EXPIRED' ? 'text-red-400' : 'text-[#EF4444]'}`}>
          {expiredCount}
        </h3>
      </div>

      <div 
        onClick={() => setActiveTab('DEBT')}
        className={`card p-5 bg-[#161717] border ${activeTab === 'DEBT' ? 'border-amber-500 bg-amber-500/10' : 'border-[#2a2c2c] hover:border-amber-500/50'} cursor-pointer transition-colors`}
      >
        <div className="flex justify-between items-start">
          <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'DEBT' ? 'text-amber-400' : 'text-slate-400'}`}>With Debt</p>
          <span className="text-base">💰</span>
        </div>
        <h3 className={`text-3xl font-black font-display mt-2 ${activeTab === 'DEBT' ? 'text-amber-400' : 'text-amber-300'}`}>
          {debtCount}
        </h3>
        {canViewFinancials && totalDebt > 0 && (
          <p className="text-[10px] text-amber-400/80 mt-1 font-mono font-bold">
            {totalDebt.toLocaleString()} EGP Total
          </p>
        )}
      </div>

      <div 
        onClick={() => setActiveTab('BIRTHDAYS')}
        className={`card p-5 bg-[#161717] border ${activeTab === 'BIRTHDAYS' ? 'border-yellow-400 bg-yellow-400/10' : 'border-[#2a2c2c] hover:border-yellow-400/50'} cursor-pointer transition-colors`}
      >
        <div className="flex justify-between items-start">
          <p className={`text-xs font-bold uppercase tracking-widest ${activeTab === 'BIRTHDAYS' ? 'text-yellow-400' : 'text-slate-400'}`}>Birthdays</p>
          <Cake className={`w-4 h-4 ${activeTab === 'BIRTHDAYS' ? 'text-yellow-400' : 'text-slate-500'}`} />
        </div>
        <h3 className={`text-3xl font-black font-display mt-2 ${activeTab === 'BIRTHDAYS' ? 'text-yellow-400' : 'text-yellow-300'}`}>
          {birthdaysCount}
        </h3>
      </div>
    </div>
  );
}

export default KpiFilterTabs;

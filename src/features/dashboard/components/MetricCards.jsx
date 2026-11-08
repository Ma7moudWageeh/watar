import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Snowflake, DollarSign, Cake } from 'lucide-react';
import { getVisibleCardsCount, getGridColsClass } from '../utils/dashboardMetrics';

export const MetricCards = ({
  isOwner,
  metrics = {},
  debtsCount = 0,
  debtsTotal = 0,
  todayBirthdays = []
}) => {
  const navigate = useNavigate();

  const visibleCardsCount = getVisibleCardsCount({
    isOwner,
    frozenMembers: metrics.frozenMembers,
    debtsCount,
    birthdaysCount: todayBirthdays.length
  });

  if (visibleCardsCount === 0) return null;

  const gridColsClass = getGridColsClass(visibleCardsCount);

  return (
    <div className={`grid ${gridColsClass} gap-6`}>
      {/* Active Members Card - Visible ONLY to Owner */}
      {isOwner && (
        <div
          onClick={() => navigate('/clients', { state: { initialTab: 'ACTIVE' } })}
          className="card p-6 bg-[#161717] border-t-4 border-[#CCFF00] flex items-center justify-between cursor-pointer hover:border-[#CCFF00] hover:scale-[1.01] transition-all shadow-sm"
        >
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Active</p>
            <h3 className="text-4xl font-black font-display text-white mt-2">{metrics.activeMembers || 0}</h3>
            <p className="text-xs text-[#CCFF00] mt-1 font-bold tracking-widest uppercase">Currently Subscribed</p>
          </div>
          <div className="p-3 bg-[#CCFF00]/10 rounded-xl border border-[#CCFF00]/20">
            <Users className="w-6 h-6 text-[#CCFF00]" />
          </div>
        </div>
      )}

      {/* Frozen Members Card - ONLY Visible if frozenCount > 0 */}
      {metrics.frozenMembers > 0 && (
        <div
          onClick={() => navigate('/clients', { state: { initialTab: 'FROZEN' } })}
          className="card p-6 bg-[#161717] border-t-4 border-[#06B6D4] flex items-center justify-between cursor-pointer hover:border-[#06B6D4] hover:scale-[1.01] transition-all shadow-sm"
        >
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Frozen</p>
            <h3 className="text-4xl font-black font-display text-[#06B6D4] mt-2">{metrics.frozenMembers}</h3>
            <p className="text-xs text-[#06B6D4]/80 mt-1 font-bold tracking-widest uppercase">Membership Paused</p>
          </div>
          <div className="p-3 bg-[#06B6D4]/10 rounded-xl border border-[#06B6D4]/20">
            <Snowflake className="w-6 h-6 text-[#06B6D4]" />
          </div>
        </div>
      )}

      {/* Outstanding Balances (Debts) Card - ONLY Visible if debtsCount > 0 */}
      {debtsCount > 0 && (
        <div
          onClick={() => navigate('/clients', { state: { initialTab: 'DEBT' } })}
          className="card p-6 bg-[#161717] border-t-4 border-amber-500 flex items-center justify-between cursor-pointer hover:border-amber-400 hover:scale-[1.01] transition-all shadow-sm"
        >
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Outstanding Balances</p>
            <h3 className="text-4xl font-black font-display text-amber-400 mt-2">{debtsCount}</h3>
            <p className="text-xs text-amber-400/80 mt-1 font-bold tracking-widest uppercase">
              {isOwner && debtsTotal > 0 ? `${debtsTotal.toLocaleString()} EGP Total` : 'Unpaid Balances'}
            </p>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
            <DollarSign className="w-6 h-6 text-amber-400" />
          </div>
        </div>
      )}

      {/* Today's Birthdays Card - ONLY Visible if todayBirthdays > 0 */}
      {todayBirthdays.length > 0 && (
        <div
          onClick={() => navigate('/clients', { state: { initialTab: 'BIRTHDAYS' } })}
          className="card p-6 bg-[#161717] border-t-4 border-yellow-400 flex items-center justify-between cursor-pointer hover:border-yellow-300 hover:scale-[1.01] transition-all shadow-sm"
        >
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Today's Birthdays</p>
            <h3 className="text-4xl font-black font-display text-yellow-400 mt-2">{todayBirthdays.length}</h3>
            <p className="text-xs text-yellow-400/80 mt-1 font-bold tracking-widest uppercase">Celebrations Today 🎂</p>
          </div>
          <div className="p-3 bg-yellow-400/10 rounded-xl border border-yellow-400/20">
            <Cake className="w-6 h-6 text-yellow-400" />
          </div>
        </div>
      )}
    </div>
  );
};

export default MetricCards;

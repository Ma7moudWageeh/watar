import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Snowflake, DollarSign } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { getVisibleCardsCount, getGridColsClass } from '../utils/dashboardMetrics';
import BirthdaysCard from './BirthdaysCard';

export const MetricCards = ({
  isOwner,
  metrics = {},
  debtsCount = 0,
  debtsTotal = 0,
  todayBirthdays = [],
}) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const visibleCardsCount = getVisibleCardsCount({
    isOwner,
    frozenMembers: metrics.frozenMembers,
    debtsCount,
    birthdaysCount: todayBirthdays.length,
  });

  if (visibleCardsCount === 0) return null;

  const gridColsClass = getGridColsClass(visibleCardsCount);

  return (
    <div className={`grid ${gridColsClass} gap-6`}>
      {/* Active Members Card - Visible ONLY to Owner */}
      {isOwner && (
        <div
          onClick={() => navigate('/clients', { state: { initialTab: 'ACTIVE' } })}
          className="card-elevated p-6 border-t-2 border-t-[#10B981] flex items-center justify-between cursor-pointer hover:border-[#10B981] transition-colors"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#868989]">
              {t('dashboard.cards.active')}
            </p>
            <h3 className="text-4xl font-extrabold text-white mt-2 watar-numeric">{metrics.activeMembers || 0}</h3>
            <p className="text-xs text-[#10B981] mt-1 font-bold tracking-widest uppercase">
              {t('dashboard.cards.currentlySubscribed')}
            </p>
          </div>
          <div className="p-3 bg-[#10B981]/10 rounded-xl border border-[#10B981]/30">
            <Users className="w-6 h-6 text-[#10B981]" strokeWidth={2} />
          </div>
        </div>
      )}

      {/* Frozen Members Card - ONLY Visible if frozenCount > 0 */}
      {metrics.frozenMembers > 0 && (
        <div
          onClick={() => navigate('/clients', { state: { initialTab: 'FROZEN' } })}
          className="card-elevated p-6 border-t-2 border-t-[#38BDF8] flex items-center justify-between cursor-pointer hover:border-[#38BDF8] transition-colors"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#868989]">
              {t('dashboard.cards.frozen')}
            </p>
            <h3 className="text-4xl font-extrabold text-[#38BDF8] mt-2 watar-numeric">{metrics.frozenMembers}</h3>
            <p className="text-xs text-[#38BDF8]/80 mt-1 font-bold tracking-widest uppercase">
              {t('dashboard.cards.membershipPaused')}
            </p>
          </div>
          <div className="p-3 bg-[#38BDF8]/10 rounded-xl border border-[#38BDF8]/30">
            <Snowflake className="w-6 h-6 text-[#38BDF8]" strokeWidth={2} />
          </div>
        </div>
      )}

      {/* Outstanding Balances (Debts) Card - ONLY Visible if debtsCount > 0 */}
      {debtsCount > 0 && (
        <div
          onClick={() => navigate('/clients', { state: { initialTab: 'DEBT' } })}
          className="card-elevated p-6 border-t-2 border-t-[#F97316] flex items-center justify-between cursor-pointer hover:border-[#F97316] transition-colors"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#868989]">
              {t('dashboard.cards.outstandingBalances')}
            </p>
            <h3 className="text-4xl font-extrabold text-[#F97316] mt-2 watar-numeric">{debtsCount}</h3>
            <p className="text-xs text-[#F97316]/80 mt-1 font-bold tracking-widest uppercase watar-numeric">
              {isOwner && debtsTotal > 0
                ? t('dashboard.cards.totalDebtAmount', { total: debtsTotal.toLocaleString() })
                : t('dashboard.cards.unpaidBalances')}
            </p>
          </div>
          <div className="p-3 bg-[#F97316]/10 rounded-xl border border-[#F97316]/30">
            <DollarSign className="w-6 h-6 text-[#F97316]" strokeWidth={2} />
          </div>
        </div>
      )}

      {/* Today's Birthdays Card - ONLY Visible if todayBirthdays > 0 */}
      <BirthdaysCard count={todayBirthdays.length} />
    </div>
  );
};

export default MetricCards;

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, ChevronRight, ChevronLeft } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';

export const TodayRevenueBadge = ({ isOwner, todayRevenue = 0 }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  if (!isOwner) return null;

  return (
    <div
      onClick={() => navigate('/reports')}
      className="flex items-center gap-3 px-4 py-2 bg-[#161717] border border-[#2A2C2C] hover:border-[#CCFF00] cursor-pointer rounded-xl transition-colors"
      title={t('dashboard.revenue.viewFinancialReports')}
    >
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-[#868989]">
          {t('dashboard.revenue.todayRevenue')}
        </p>
        <p className="text-base font-extrabold font-mono watar-numeric text-[#CCFF00]">
          {todayRevenue.toFixed(2)} {t('common.currency')}
        </p>
      </div>
      <div className="p-2 bg-[#CCFF00]/10 rounded-lg border border-[#CCFF00]/30">
        <CreditCard className="w-4 h-4 text-[#CCFF00]" strokeWidth={2} />
      </div>
    </div>
  );
};

export const RevenueWidget = ({
  isOwner,
  recentPayments = [],
  onNavigateToClient,
}) => {
  const navigate = useNavigate();
  const { t, isRTL, lang } = useLanguage();
  if (!isOwner) return null;

  const ChevronIcon = isRTL ? ChevronLeft : ChevronRight;

  return (
    <div className="card overflow-hidden flex flex-col">
      <div className="border-b border-[#2A2C2C] bg-[#161717] px-6 py-4 flex items-center justify-between">
        <h3 className="font-bold tracking-wider uppercase text-white text-sm flex items-center">
          <CreditCard className="w-4 h-4 me-2 text-[#CCFF00]" strokeWidth={2} /> {t('dashboard.revenue.recentActivity')}
        </h3>
        <button
          onClick={() => navigate('/reports')}
          className="text-xs font-bold uppercase tracking-wider text-[#CCFF00] hover:underline flex items-center"
        >
          {t('dashboard.revenue.allBtn')} <ChevronIcon className="w-3.5 h-3.5 ms-0.5" strokeWidth={2} />
        </button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-3 bg-[#111111]">
        {recentPayments.map((p) => (
          <div
            key={p.id}
            onClick={() => {
              if (p.client_id) {
                onNavigateToClient?.(p.client_id);
              }
            }}
            className={`p-4 bg-[#161717] hover:bg-[#202222] rounded-xl border border-[#2A2C2C] flex items-center justify-between text-xs transition-colors ${p.client_id ? 'cursor-pointer hover:border-[#363939]' : ''}`}
          >
            <div>
              <p className="font-bold text-white text-sm uppercase tracking-wide">
                {p.client_name || t('dashboard.revenue.walkIn')}
              </p>
              <p className="text-[#868989] mt-1 uppercase font-bold text-[10px] tracking-widest">
                {p.package_title ? localizePackageName(p.package_title, lang) : p.type}
              </p>
              <p className="text-[#B4B8B8] font-mono watar-numeric text-[10px] mt-1" dir="ltr">
                {formatDateDDMMYYYY(p.paid_at)}
              </p>
            </div>
            <div className="text-end">
              <span className="font-extrabold text-[#10B981] text-lg watar-numeric" dir="ltr">
                +{p.amount.toFixed(0)}
              </span>
            </div>
          </div>
        ))}

        {recentPayments.length === 0 && (
          <div className="p-6 text-center text-[#868989] font-bold uppercase tracking-widest text-xs">
            {t('dashboard.revenue.noTransactions')}
          </div>
        )}
      </div>
    </div>
  );
};

export default RevenueWidget;

import React from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { WhatsAppSingleButton } from '../../../components/common/WhatsAppButton';
import { calculateDaysRemaining } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';

export const ExpiringTable = ({
  isOwner,
  loading,
  expiringClients = [],
  onNavigateToClient,
  onOpenRenewModal,
}) => {
  const { t, lang } = useLanguage();

  const formatTimeLeft = (daysRemaining) => {
    const days = Number(daysRemaining);
    if (days === 0) return t('common.time.today');
    if (days === 1) return t('common.time.oneDay');
    return t('common.time.daysCount', { days });
  };

  return (
    <div id="alerts-widget" className={`${isOwner ? 'lg:col-span-2' : 'col-span-full w-full'} card overflow-hidden flex flex-col`}>
      <div className="border-b border-[#2A2C2C] bg-[#161717] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[#F97316] font-bold tracking-wide text-sm">
          <Clock className="w-4 h-4 text-[#F97316]" strokeWidth={2} />
          <span>{t('dashboard.expiring.title')}</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/30 watar-numeric">
            {expiringClients.length}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-[#868989] font-bold uppercase tracking-wider text-sm">
          {t('dashboard.expiring.loadingAlerts')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-[#202222] text-[#868989] text-xs uppercase tracking-widest font-bold border-b border-[#2A2C2C]">
                <th className="px-5 py-4 text-start">{t('dashboard.expiring.colMember')}</th>
                <th className="px-5 py-4 text-start">{t('dashboard.expiring.colPackage')}</th>
                <th className="px-5 py-4 text-start">{t('dashboard.expiring.colTimeLeft')}</th>
                <th className="px-5 py-4 text-end">{t('dashboard.expiring.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2C2C] text-sm">
              {expiringClients.map((sub) => {
                const endDate = sub.end_date || sub.subscription_end || sub.latest_end_date;
                const daysLeft = calculateDaysRemaining(endDate) ?? (sub.days_remaining !== undefined ? sub.days_remaining : sub.days_left);
                return (
                  <tr
                    key={sub.id}
                    onClick={() => onNavigateToClient?.(sub.client_id)}
                    className="cursor-pointer hover:bg-[#202222] transition-colors"
                  >
                    <td className="px-5 py-4 font-bold text-white">
                      {sub.client_name}{' '}
                      <span className="text-[#868989] text-xs font-mono ms-1 watar-numeric" dir="ltr">
                        ({sub.client_code})
                      </span>
                    </td>
                    <td className="px-5 py-4 text-[#B4B8B8] font-medium">{localizePackageName(sub.package_title, lang)}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/30 watar-numeric">
                        {formatTimeLeft(daysLeft)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-end" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <WhatsAppSingleButton
                          client={{ ...sub, name: sub.client_name, phone: sub.client_phone }}
                          context="EXPIRING"
                          disabled={!sub.client_phone}
                          size="md"
                        />
                        <button
                          onClick={(e) => { e.stopPropagation(); onOpenRenewModal?.(sub); }}
                          className="inline-flex items-center px-4 py-2 bg-[#CCFF00] text-[#111111] hover:bg-[#b8e600] rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5 me-1.5" strokeWidth={2} /> {t('dashboard.expiring.renewBtn')}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {expiringClients.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-[#868989] font-bold uppercase tracking-widest text-xs">
                    {t('dashboard.expiring.empty')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ExpiringTable;

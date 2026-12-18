import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';
import { StatusBadge } from './StatusBadge';

export const SubscriptionsHistoryTable = ({
  subscriptionHistory = [],
  canDeleteSub,
  onEditSub,
  onDeleteSub,
}) => {
  const { t, lang } = useLanguage();

  return (
    <div className="card overflow-hidden">
      <table className="w-full text-start text-sm border-collapse">
        <thead>
          <tr className="bg-[#202222]/60 text-slate-400 text-xs uppercase tracking-wider">
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.subColPackage')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.subColStart')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.subColEnd')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.subColPrice')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.subColPaid')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.subColRemaining')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.subColStatus')}</th>
            <th className="px-4 py-3 text-end text-xs font-semibold text-gray-400 uppercase tracking-wider">
              {t('clients.profile.subColActions')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {subscriptionHistory.length > 0 ? (
            subscriptionHistory.map((sub) => (
              <tr key={sub.id} className="hover:bg-[#202222]/20 transition-colors">
                <td className="px-5 py-3.5 font-medium text-white">{localizePackageName(sub.package_title, lang) || '-'}</td>
                <td className="px-5 py-3.5 text-slate-300 font-mono watar-numeric" dir="ltr">
                  {formatDateDDMMYYYY(sub.start_date)}
                </td>
                <td className="px-5 py-3.5 text-slate-300 font-mono watar-numeric" dir="ltr">
                  {formatDateDDMMYYYY(sub.end_date)}
                </td>
                <td className="px-5 py-3.5 text-white font-semibold watar-numeric">
                  {sub.price || 0} {t('common.currency')}
                </td>
                <td className="px-5 py-3.5 text-[#CCFF00] font-semibold watar-numeric">
                  {sub.paid_amount !== undefined && sub.paid_amount !== null ? sub.paid_amount : (sub.price || 0)} {t('common.currency')}
                </td>
                <td className="px-5 py-3.5 font-semibold watar-numeric">
                  {Number(sub.remaining_amount) > 0 ? (
                    <span className="text-amber-400 font-bold">{sub.remaining_amount} {t('common.currency')}</span>
                  ) : (
                    <span className="text-slate-500 font-normal">0 {t('common.currency')}</span>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={sub.status} />
                </td>
                <td className="px-4 py-3.5 text-end">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditSub(sub)}
                      title={t('clients.profile.editSubTooltip')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#CCFF00] hover:bg-[#CCFF00]/10 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    {canDeleteSub && (
                      <button
                        type="button"
                        onClick={() => onDeleteSub(sub.id)}
                        title={t('clients.profile.deleteSubTooltip')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                {t('clients.profile.noSubscriptions')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default SubscriptionsHistoryTable;

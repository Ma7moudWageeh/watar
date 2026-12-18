import React from 'react';
import { Printer } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';

export const PaymentsHistoryTable = ({ payments = [], onReprintPayment }) => {
  const { t, lang } = useLanguage();

  return (
    <div className="card overflow-hidden">
      <table className="w-full text-start text-sm border-collapse">
        <thead>
          <tr className="bg-[#202222]/60 text-slate-400 text-xs uppercase tracking-wider">
            <th className="px-5 py-3 font-medium text-start">#</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.payColPackage')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.payColAmount')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.payColType')}</th>
            <th className="px-5 py-3 font-medium text-start">{t('clients.profile.payColDate')}</th>
            <th className="px-5 py-3 font-medium text-end">{t('clients.profile.payColReceipt')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {payments.length > 0 ? (
            payments.map((pay) => (
              <tr key={pay.id} className="hover:bg-[#202222]/20 transition-colors">
                <td className="px-5 py-3.5 text-slate-500 font-mono text-xs watar-numeric" dir="ltr">{pay.id}</td>
                <td className="px-5 py-3.5 text-white">{pay.package_title ? localizePackageName(pay.package_title, lang) : (pay.note || '-')}</td>
                <td className="px-5 py-3.5 text-[#CCFF00] font-semibold watar-numeric">
                  {pay.amount} {t('common.currency')}
                </td>
                <td className="px-5 py-3.5">
                  <span className="px-2 py-0.5 rounded-xl text-xs bg-[#202222] text-slate-300 capitalize">{pay.type}</span>
                </td>
                <td className="px-5 py-3.5 text-slate-300 font-mono text-xs watar-numeric" dir="ltr">
                  {formatDateDDMMYYYY(pay.paid_at) || '-'}
                </td>
                <td className="px-5 py-3.5 text-end">
                  <button
                    onClick={() => onReprintPayment(pay)}
                    className="flex items-center gap-1.5 ms-auto px-4 py-2 text-xs text-slate-300 hover:text-white bg-[#161717] hover:bg-[#202222] border border-[#2a2c2c] rounded-xl transition-colors"
                    title={t('clients.profile.reprintTooltip')}
                  >
                    <Printer className="w-3.5 h-3.5" /> {t('common.actions.reprint')}
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                {t('clients.profile.noPayments')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default PaymentsHistoryTable;

import React from 'react';
import { Printer } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';

export function PaymentsLedgerTable({ payments, onPrintReceipt }) {
  const { t, lang } = useLanguage();

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="bg-[#202222]/50 text-slate-300 text-sm">
            <th className="px-6 py-4 font-medium text-start">{t('reports.paymentsTable.colDate')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('reports.paymentsTable.colClient')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('reports.paymentsTable.colTypePackage')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('reports.paymentsTable.colNote')}</th>
            <th className="px-6 py-4 font-medium text-end">{t('reports.paymentsTable.colAmount')}</th>
            <th className="px-6 py-4 font-medium text-end">{t('reports.paymentsTable.colReceipt')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {payments.map((p) => (
            <tr key={p.id} className="hover:bg-[#202222]/20 transition-colors">
              <td className="px-6 py-4 text-slate-400 text-sm font-mono watar-numeric" dir="ltr">
                {formatDateDDMMYYYY(p.paid_at) || '-'}
              </td>
              <td className="px-6 py-4 font-medium text-white">
                {p.client_name || t('reports.paymentsTable.clientFallback')}{' '}
                <span className="text-slate-500 text-xs font-mono watar-numeric" dir="ltr">({p.client_code})</span>
              </td>
              <td className="px-6 py-4 text-slate-300 capitalize">{p.package_title ? localizePackageName(p.package_title, lang) : p.type}</td>
              <td className="px-6 py-4 text-slate-400 text-sm">{p.note || '-'}</td>
              <td className="px-6 py-4 text-end font-bold text-brand-success watar-numeric" dir="ltr">
                +{p.amount.toFixed(2)} {t('common.currency')}
              </td>
              <td className="px-6 py-4 text-end">
                <button
                  onClick={() => onPrintReceipt(p)}
                  className="p-1.5 bg-[#202222] hover:bg-[#242626] text-brand-accent rounded-xl transition-colors border border-[#2a2c2c]"
                  title={t('reports.paymentsTable.printTooltip')}
                >
                  <Printer className="w-4 h-4" />
                </button>
              </td>
            </tr>
          ))}
          {payments.length === 0 && (
            <tr>
              <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                {t('reports.paymentsTable.empty')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

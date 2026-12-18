import React from 'react';
import { Trash2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';

export function ExpensesLogTable({ expenses, onExpenseDelete }) {
  const { t } = useLanguage();

  const translateCategory = (cat) => {
    const key = `reports.categories.${cat || 'Miscellaneous'}`;
    const label = t(key);
    return label === key ? (cat || t('reports.categories.Miscellaneous')) : label;
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="bg-[#202222]/50 text-slate-300 text-sm">
            <th className="px-6 py-4 font-medium text-start">{t('reports.expensesTable.colDate')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('reports.expensesTable.colTitle')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('reports.expensesTable.colCategory')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('reports.expensesTable.colNotes')}</th>
            <th className="px-6 py-4 font-medium text-end">{t('reports.expensesTable.colAmount')}</th>
            <th className="px-6 py-4 font-medium text-end" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {expenses.map((e) => (
            <tr key={e.id} className="hover:bg-[#202222]/20 transition-colors">
              <td className="px-6 py-4 text-slate-400 text-sm font-mono watar-numeric" dir="ltr">
                {formatDateDDMMYYYY(e.expense_date) || '-'}
              </td>
              <td className="px-6 py-4 font-medium text-white">{e.title}</td>
              <td className="px-6 py-4">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#202222] text-slate-300">
                  {translateCategory(e.category)}
                </span>
              </td>
              <td className="px-6 py-4 text-slate-400 text-sm">{e.description || '-'}</td>
              <td className="px-6 py-4 text-end font-bold text-brand-danger watar-numeric" dir="ltr">
                -{e.amount.toFixed(2)} {t('common.currency')}
              </td>
              <td className="px-6 py-4 text-end">
                <button onClick={() => onExpenseDelete(e.id)} className="text-slate-500 hover:text-red-400 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </td>
            </tr>
          ))}
          {expenses.length === 0 && (
            <tr>
              <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                {t('reports.expensesTable.empty')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

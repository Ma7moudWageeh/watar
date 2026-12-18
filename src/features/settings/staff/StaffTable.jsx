import React from 'react';
import { Shield, Trash2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';

export function StaffTable({ staffList, onDeleteStaff }) {
  const { t } = useLanguage();

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="bg-[#202222]/50 text-slate-300 text-sm">
            <th className="px-6 py-4 font-medium text-start">{t('settings.staff.colFullName')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('settings.staff.colUsername')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('settings.staff.colRole')}</th>
            <th className="px-6 py-4 font-medium text-start">{t('settings.staff.colCreated')}</th>
            <th className="px-6 py-4 font-medium text-end">{t('settings.staff.colActions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {staffList.map((acc) => {
            const isPrimaryAccount = acc.role === 'owner' && (Number(acc.id) === 1 || acc.username === 'admin');
            return (
              <tr key={acc.id} className="hover:bg-[#202222]/20 transition-colors">
                <td className="px-6 py-4 font-medium text-white">{acc.full_name}</td>
                <td className="px-6 py-4 text-slate-300 font-mono" dir="ltr">{acc.username}</td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      isPrimaryAccount
                        ? 'bg-[#CCFF00] text-black font-black uppercase tracking-wider border-[#CCFF00]/20'
                        : 'bg-[#202222] text-slate-300 border-slate-600'
                    }`}
                  >
                    <Shield className="w-3 h-3" />
                    {isPrimaryAccount ? t('common.roles.owner') : t('common.roles.reception')}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-400 text-sm font-mono watar-numeric" dir="ltr">
                  {acc.created_at ? formatDateDDMMYYYY(acc.created_at) : '-'}
                </td>
                <td className="px-6 py-4 text-end">
                  {!isPrimaryAccount ? (
                    <button
                      onClick={() => onDeleteStaff(acc.id, acc.username)}
                      className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
                      title={t('settings.staff.deleteTooltip')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <span className="text-slate-600 text-xs italic">{t('settings.staff.protectedLabel')}</span>
                  )}
                </td>
              </tr>
            );
          })}
          {staffList.length === 0 && (
            <tr>
              <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                {t('settings.staff.empty')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

import React from 'react';
import { Plus } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function ReportsHeader({ onOpenExpenseModal }) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
      <div className="border-s-[3px] border-[#CCFF00] ps-4">
        <h1 className="text-3xl font-extrabold uppercase tracking-wider text-white">
          {t('reports.header.title')}
        </h1>
        <p className="text-[#868989] mt-1 text-sm">{t('reports.header.subtitle')}</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onOpenExpenseModal}
          className="flex items-center px-4 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl transition-colors font-bold text-sm"
        >
          <Plus className="w-5 h-5 me-2" strokeWidth={2} /> {t('reports.header.logExpense')}
        </button>
      </div>
    </div>
  );
}

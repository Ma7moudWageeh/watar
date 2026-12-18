import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import DateInput from '../../../components/DateInput';

export function LogExpenseModal({
  isOpen,
  expenseFormData,
  setExpenseFormData,
  expenseError,
  categories,
  onClose,
  onSubmit,
}) {
  const { t } = useLanguage();
  if (!isOpen) return null;

  const translateCategory = (cat) => {
    const key = `reports.categories.${cat}`;
    const label = t(key);
    return label === key ? cat : label;
  };

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-[70]">
      <div className="bg-brand-surface border border-[#2a2c2c] rounded-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center bg-brand-panel">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
            {t('reports.expenseModal.title')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          {expenseError && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-xl text-sm">
              {expenseError}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
              {t('reports.expenseModal.expenseTitle')}
            </label>
            <input
              type="text"
              value={expenseFormData.title}
              onChange={(e) => setExpenseFormData((prev) => ({ ...prev, title: e.target.value }))}
              placeholder={t('reports.expenseModal.expenseTitlePlaceholder')}
              className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-brand-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
                {t('reports.expenseModal.amountLabel')}
              </label>
              <input
                type="number"
                step="0.01"
                value={expenseFormData.amount}
                onChange={(e) => setExpenseFormData((prev) => ({ ...prev, amount: e.target.value }))}
                placeholder="150.00"
                className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-brand-accent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
                {t('reports.expenseModal.categoryLabel')}
              </label>
              <select
                value={expenseFormData.category}
                onChange={(e) => setExpenseFormData((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateCategory(cat)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
              {t('reports.expenseModal.dateLabel')}
            </label>
            <DateInput
              value={expenseFormData.expense_date}
              onChange={(iso) => setExpenseFormData((prev) => ({ ...prev, expense_date: iso }))}
              className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-brand-accent font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
              {t('reports.expenseModal.notesLabel')}
            </label>
            <textarea
              value={expenseFormData.notes}
              onChange={(e) => setExpenseFormData((prev) => ({ ...prev, notes: e.target.value }))}
              rows="2"
              className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#2a2c2c]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-[#202222] hover:bg-slate-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2.5 bg-brand-accent hover:bg-[#b8e600] text-black rounded-xl text-sm font-semibold"
            >
              {t('reports.expenseModal.saveExpense')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

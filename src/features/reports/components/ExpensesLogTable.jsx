import React from 'react';
import { Trash2 } from 'lucide-react';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';

export function ExpensesLogTable({ expenses, onExpenseDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#202222]/50 text-slate-300 text-sm">
            <th className="px-6 py-4 font-medium">Date</th>
            <th className="px-6 py-4 font-medium">Expense Title</th>
            <th className="px-6 py-4 font-medium">Category</th>
            <th className="px-6 py-4 font-medium">Notes</th>
            <th className="px-6 py-4 font-medium text-right">Amount</th>
            <th className="px-6 py-4 font-medium text-right"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {expenses.map((e) => (
            <tr key={e.id} className="hover:bg-[#202222]/20 transition-colors">
              <td className="px-6 py-4 text-slate-400 text-sm font-mono">{formatDateDDMMYYYY(e.expense_date) || '—'}</td>
              <td className="px-6 py-4 font-medium text-white">{e.title}</td>
              <td className="px-6 py-4">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#202222] text-slate-300">
                  {e.category || 'Miscellaneous'}
                </span>
              </td>
              <td className="px-6 py-4 text-slate-400 text-sm">{e.description || '-'}</td>
              <td className="px-6 py-4 text-right font-bold text-brand-danger">-{e.amount.toFixed(2)} EGP</td>
              <td className="px-6 py-4 text-right">
                <button onClick={() => onExpenseDelete(e.id)} className="text-slate-500 hover:text-red-400 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </td>
            </tr>
          ))}
          {expenses.length === 0 && (
            <tr>
              <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                No expenses found for selected timeframe.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

import React from 'react';
import { Plus } from 'lucide-react';

export function ReportsHeader({ onOpenExpenseModal }) {
  return (
    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
      <div>
        <h1 className="text-3xl font-black font-display uppercase tracking-wider text-white">Reports & Analytics</h1>
        <p className="text-slate-400 mt-1">Track financial performance, membership growth, and plan sales.</p>
      </div>

      <div className="flex items-center space-x-3">
        <button
          onClick={onOpenExpenseModal}
          className="flex items-center px-4 py-2.5 bg-brand-accent hover:bg-[#b8e600] text-black rounded-xl transition-colors font-medium shadow"
        >
          <Plus className="w-5 h-5 mr-2" /> Log Expense
        </button>
      </div>
    </div>
  );
}

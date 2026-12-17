import React from 'react';
import { Plus } from 'lucide-react';

export function ReportsHeader({ onOpenExpenseModal }) {
  return (
    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
      <div className="border-l-[3px] border-[#CCFF00] pl-4">
        <h1 className="text-3xl font-extrabold uppercase tracking-wider text-white">Reports and Analytics</h1>
        <p className="text-[#868989] mt-1 text-sm">Track financial performance, membership growth, and plan sales.</p>
      </div>

      <div className="flex items-center space-x-3">
        <button
          onClick={onOpenExpenseModal}
          className="flex items-center px-4 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl transition-colors font-bold text-sm"
        >
          <Plus className="w-5 h-5 mr-2" strokeWidth={2} /> Log Expense
        </button>
      </div>
    </div>
  );
}

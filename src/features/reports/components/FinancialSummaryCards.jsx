import React from 'react';
import { DollarSign, ArrowUpRight, ArrowDownRight, TrendingUp } from 'lucide-react';

export function FinancialSummaryCards({ summary }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="card p-6 bg-brand-panel border-[#2a2c2c] flex justify-between items-start">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Revenue</p>
          <h3 className="text-3xl font-black font-display uppercase tracking-wider text-brand-success mt-2">
            {summary.revenue.toFixed(2)} EGP
          </h3>
          <div className="flex items-center text-xs font-semibold text-brand-success mt-2">
            <ArrowUpRight className="w-4 h-4 mr-1" /> Gross Inflow
          </div>
        </div>
        <div className="p-3 bg-brand-success/10 rounded border border-brand-success/20">
          <DollarSign className="w-6 h-6 text-brand-success" />
        </div>
      </div>

      <div className="card p-6 bg-brand-panel border-[#2a2c2c] flex justify-between items-start">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Expenses</p>
          <h3 className="text-3xl font-black font-display uppercase tracking-wider text-brand-danger mt-2">
            {summary.expenses.toFixed(2)} EGP
          </h3>
          <div className="flex items-center text-xs font-semibold text-brand-danger mt-2">
            <ArrowDownRight className="w-4 h-4 mr-1" /> Logged Outflows
          </div>
        </div>
        <div className="p-3 bg-brand-danger/10 rounded border border-brand-danger/20">
          <DollarSign className="w-6 h-6 text-brand-danger" />
        </div>
      </div>

      <div className="card p-6 bg-brand-panel border-[#2a2c2c] flex justify-between items-start">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Net Profit / Loss</p>
          <h3
            className={`text-3xl font-black font-display uppercase tracking-wider mt-2 ${
              summary.netProfit >= 0 ? 'text-white' : 'text-brand-danger'
            }`}
          >
            {summary.netProfit.toFixed(2)} EGP
          </h3>
          <div
            className={`flex items-center text-xs font-semibold mt-2 ${
              summary.netProfit >= 0 ? 'text-brand-success' : 'text-brand-danger'
            }`}
          >
            <TrendingUp className="w-4 h-4 mr-1" /> {summary.netProfit >= 0 ? 'Positive Margin' : 'Negative Margin'}
          </div>
        </div>
        <div className="p-3 bg-brand-accent/10 rounded border border-brand-accent/20">
          <TrendingUp className="w-6 h-6 text-brand-accent" />
        </div>
      </div>
    </div>
  );
}

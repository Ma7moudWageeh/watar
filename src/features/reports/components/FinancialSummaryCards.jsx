import React from 'react';
import { DollarSign, ArrowUpRight, ArrowDownRight, TrendingUp } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function FinancialSummaryCards({ summary }) {
  const { t } = useLanguage();
  const currency = t('common.currency');

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="card-elevated p-6 flex justify-between items-start">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#868989]">
            {t('reports.summary.totalRevenue')}
          </p>
          <h3 className="text-3xl font-extrabold uppercase tracking-tight text-[#10B981] mt-2 watar-numeric">
            {summary.revenue.toFixed(2)} {currency}
          </h3>
          <div className="flex items-center text-xs font-semibold text-[#10B981] mt-2">
            <ArrowUpRight className="w-4 h-4 me-1" strokeWidth={2} /> {t('reports.summary.grossInflow')}
          </div>
        </div>
        <div className="p-3 bg-[#10B981]/10 rounded-xl border border-[#10B981]/30">
          <DollarSign className="w-6 h-6 text-[#10B981]" strokeWidth={2} />
        </div>
      </div>

      <div className="card-elevated p-6 flex justify-between items-start">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#868989]">
            {t('reports.summary.totalExpenses')}
          </p>
          <h3 className="text-3xl font-extrabold uppercase tracking-tight text-[#F43F5E] mt-2 watar-numeric">
            {summary.expenses.toFixed(2)} {currency}
          </h3>
          <div className="flex items-center text-xs font-semibold text-[#F43F5E] mt-2">
            <ArrowDownRight className="w-4 h-4 me-1" strokeWidth={2} /> {t('reports.summary.loggedOutflows')}
          </div>
        </div>
        <div className="p-3 bg-[#F43F5E]/10 rounded-xl border border-[#F43F5E]/30">
          <DollarSign className="w-6 h-6 text-[#F43F5E]" strokeWidth={2} />
        </div>
      </div>

      <div className="card-elevated p-6 flex justify-between items-start">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#868989]">
            {t('reports.summary.netProfitLoss')}
          </p>
          <h3
            className={`text-3xl font-extrabold uppercase tracking-tight mt-2 watar-numeric ${
              summary.netProfit >= 0 ? 'text-white' : 'text-[#F43F5E]'
            }`}
          >
            {summary.netProfit.toFixed(2)} {currency}
          </h3>
          <div
            className={`flex items-center text-xs font-semibold mt-2 ${
              summary.netProfit >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'
            }`}
          >
            <TrendingUp className="w-4 h-4 me-1" strokeWidth={2} />{' '}
            {summary.netProfit >= 0 ? t('reports.summary.positiveMargin') : t('reports.summary.negativeMargin')}
          </div>
        </div>
        <div className="p-3 bg-[#CCFF00]/10 rounded-xl border border-[#CCFF00]/30">
          <TrendingUp className="w-6 h-6 text-[#CCFF00]" strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

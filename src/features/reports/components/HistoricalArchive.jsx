import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  AreaChart, Area,
} from 'recharts';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';
import { useHistoricalArchive } from '../hooks/useHistoricalArchive';

const formatMonth = (yyyy_mm, lang) => {
  const [year, month] = yyyy_mm.split('-');
  const date = new Date(year, parseInt(month, 10) - 1);
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
  return `${date.toLocaleString(locale, { month: 'long' })} ${year} (${yyyy_mm})`;
};

export default function HistoricalArchive() {
  const { t, lang } = useLanguage();
  const {
    historicalData,
    selectedMonth,
    setSelectedMonth,
    loading,
    activeTab,
    setActiveTab,
    monthDetails,
  } = useHistoricalArchive();

  const currency = t('common.currency');
  const translateCategory = (cat) => {
    const key = `reports.categories.${cat || 'Miscellaneous'}`;
    const label = t(key);
    return label === key ? (cat || t('reports.categories.Miscellaneous')) : label;
  };

  if (loading && historicalData.length === 0) {
    return <div className="p-8 text-center text-slate-400">{t('reports.archive.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 bg-brand-panel p-4 rounded-xl border border-[#2a2c2c] flex-wrap">
        <label htmlFor="month-selector" className="text-slate-400 font-bold uppercase tracking-widest text-sm">
          {t('reports.archive.selectMonth')}
        </label>
        <div className="relative">
          <select
            id="month-selector"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="appearance-none bg-[#242626] text-white font-semibold border border-[#2a2c2c] rounded-xl ps-4 pe-10 py-2.5 focus:border-[#CCFF00] focus:outline-none transition-colors cursor-pointer watar-numeric"
          >
            {[...historicalData].reverse().map((data) => (
              <option key={data.month} value={data.month}>
                {formatMonth(data.month, lang)}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 end-0 flex items-center px-3 text-slate-400">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
            </svg>
          </div>
        </div>
      </div>

      {monthDetails && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card-elevated p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#868989]">{t('reports.summary.totalRevenue')}</p>
            <h3 className="text-2xl font-extrabold uppercase text-[#10B981] mt-1 watar-numeric">
              {monthDetails.totalIncome.toFixed(2)} {currency}
            </h3>
          </div>
          <div className="card-elevated p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#868989]">{t('reports.summary.totalExpenses')}</p>
            <h3 className="text-2xl font-extrabold uppercase text-[#F43F5E] mt-1 watar-numeric">
              {monthDetails.totalExpenses.toFixed(2)} {currency}
            </h3>
          </div>
          <div className="card-elevated p-5 border-t-2" style={{ borderTopColor: monthDetails.netProfit >= 0 ? '#10B981' : '#F43F5E' }}>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#868989]">{t('reports.summary.netProfit')}</p>
            <h3 className={`text-2xl font-extrabold uppercase mt-1 watar-numeric ${monthDetails.netProfit >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'}`}>
              {monthDetails.netProfit.toFixed(2)} {currency}
            </h3>
          </div>
          <div className="card-elevated p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#868989]">{t('reports.summary.activeSubscriptions')}</p>
            <h3 className="text-2xl font-extrabold uppercase text-white mt-1 watar-numeric">{monthDetails.subscriptionCount}</h3>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 h-80 flex flex-col">
          <h3 className="text-sm font-bold tracking-wider uppercase text-white mb-4">{t('reports.archive.revenueVsExpenses')}</h3>
          <div className="flex-1" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={historicalData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A2C2C" vertical={false} />
                <XAxis dataKey="month" stroke="#868989" tick={{ fill: '#868989', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#868989" tick={{ fill: '#868989', fontSize: 10 }} axisLine={false} tickLine={false} />
                <RechartsTooltip
                  cursor={{ fill: '#202222' }}
                  contentStyle={{ backgroundColor: '#161717', borderColor: '#2A2C2C', color: '#FFFFFF', borderRadius: '8px' }}
                  itemStyle={{ fontWeight: 'bold' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', color: '#B4B8B8' }} />
                <Bar dataKey="totalIncome" name={t('reports.archive.incomeLegend')} fill="#CCFF00" radius={[4, 4, 0, 0]} />
                <Bar dataKey="totalExpenses" name={t('reports.archive.expensesLegend')} fill="#F43F5E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 h-80 flex flex-col">
          <h3 className="text-sm font-bold tracking-wider uppercase text-white mb-4">{t('reports.archive.netProfitTrend')}</h3>
          <div className="flex-1" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historicalData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A2C2C" vertical={false} />
                <XAxis dataKey="month" stroke="#868989" tick={{ fill: '#868989', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#868989" tick={{ fill: '#868989', fontSize: 10 }} axisLine={false} tickLine={false} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: '#161717', borderColor: '#2A2C2C', color: '#FFFFFF', borderRadius: '8px' }}
                />
                <Area type="monotone" dataKey="netProfit" name={t('reports.archive.netProfitLegend')} stroke="#CCFF00" strokeWidth={2.5} fill="#CCFF00" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {monthDetails && (
        <div className="card overflow-hidden">
          <div className="border-b border-[#2a2c2c] bg-brand-panel px-6 py-4 flex items-center justify-between">
            <div className="flex gap-6">
              <button
                onClick={() => setActiveTab('income')}
                className={`font-semibold text-sm uppercase tracking-wider transition-colors pb-1 border-b-2 watar-numeric ${
                  activeTab === 'income'
                    ? 'text-brand-accent border-brand-accent'
                    : 'text-slate-400 border-transparent hover:text-slate-200'
                }`}
              >
                {t('reports.tabs.incomeLog', { count: monthDetails.incomeItems.length })}
              </button>
              <button
                onClick={() => setActiveTab('expenses')}
                className={`font-semibold text-sm uppercase tracking-wider transition-colors pb-1 border-b-2 watar-numeric ${
                  activeTab === 'expenses'
                    ? 'text-brand-accent border-brand-accent'
                    : 'text-slate-400 border-transparent hover:text-slate-200'
                }`}
              >
                {t('reports.tabs.expensesLog', { count: monthDetails.expenseItems.length })}
              </button>
            </div>
          </div>

          <div className="bg-[#161717]">
            {activeTab === 'income' ? (
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="bg-[#202222] text-slate-400 text-xs uppercase tracking-widest font-black sticky top-0">
                      <th className="px-5 py-3 text-start">{t('reports.archive.colDate')}</th>
                      <th className="px-5 py-3 text-start">{t('reports.archive.colClient')}</th>
                      <th className="px-5 py-3 text-start">{t('reports.archive.colPackageType')}</th>
                      <th className="px-5 py-3 text-end">{t('reports.archive.colAmount')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2c2c] text-sm">
                    {monthDetails.incomeItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[#202222]/50 transition-colors">
                        <td className="px-5 py-3 text-slate-400 font-mono text-xs watar-numeric" dir="ltr">
                          {formatDateDDMMYYYY(item.date) || '-'}
                        </td>
                        <td className="px-5 py-3 text-white font-bold">{item.client_name || t('reports.archive.walkIn')}</td>
                        <td className="px-5 py-3 text-slate-300">{item.package_title ? localizePackageName(item.package_title, lang) : item.type}</td>
                        <td className="px-5 py-3 text-end text-brand-success font-bold watar-numeric" dir="ltr">
                          +{item.amount.toFixed(2)} {currency}
                        </td>
                      </tr>
                    ))}
                    {monthDetails.incomeItems.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-slate-500 text-xs">
                          {t('reports.archive.emptyIncome')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="bg-[#202222] text-slate-400 text-xs uppercase tracking-widest font-black sticky top-0">
                      <th className="px-5 py-3 text-start">{t('reports.archive.colDate')}</th>
                      <th className="px-5 py-3 text-start">{t('reports.archive.colCategory')}</th>
                      <th className="px-5 py-3 text-start">{t('reports.archive.colDescription')}</th>
                      <th className="px-5 py-3 text-end">{t('reports.archive.colAmount')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2c2c] text-sm">
                    {monthDetails.expenseItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[#202222]/50 transition-colors">
                        <td className="px-5 py-3 text-slate-400 font-mono text-xs watar-numeric" dir="ltr">
                          {formatDateDDMMYYYY(item.date) || '-'}
                        </td>
                        <td className="px-5 py-3">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#202222] text-slate-300">
                            {translateCategory(item.category)}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-white font-bold">
                          {item.title} {item.description ? `- ${item.description}` : ''}
                        </td>
                        <td className="px-5 py-3 text-end text-brand-danger font-bold watar-numeric" dir="ltr">
                          -{item.amount.toFixed(2)} {currency}
                        </td>
                      </tr>
                    ))}
                    {monthDetails.expenseItems.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-slate-500 text-xs">
                          {t('reports.archive.emptyExpenses')}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

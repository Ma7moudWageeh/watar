import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';

const TIMEFRAME_KEYS = [
  { key: 'today', labelKey: 'reports.timeframes.today' },
  { key: 'week', labelKey: 'reports.timeframes.week' },
  { key: 'month', labelKey: 'reports.timeframes.month' },
  { key: 'historical', labelKey: 'reports.timeframes.historical' },
];

export function TimeframeSelector({ timeframe, onSelectTimeframe }) {
  const { t } = useLanguage();

  return (
    <div className="flex gap-2 bg-brand-panel p-1 rounded border border-[#2a2c2c] w-fit flex-wrap">
      {TIMEFRAME_KEYS.map((tf) => (
        <button
          key={tf.key}
          onClick={() => onSelectTimeframe(tf.key)}
          className={`px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors ${
            timeframe === tf.key
              ? 'bg-[#202222] text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {t(tf.labelKey)}
        </button>
      ))}
    </div>
  );
}

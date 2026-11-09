import React from 'react';

const TIMEFRAMES = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'historical', label: 'All-Time Monthly Archive' },
];

export function TimeframeSelector({ timeframe, onSelectTimeframe }) {
  return (
    <div className="flex space-x-2 bg-brand-panel p-1 rounded border border-[#2a2c2c] w-fit">
      {TIMEFRAMES.map((tf) => (
        <button
          key={tf.key}
          onClick={() => onSelectTimeframe(tf.key)}
          className={`px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors ${
            timeframe === tf.key
              ? 'bg-[#202222] text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {tf.label}
        </button>
      ))}
    </div>
  );
}

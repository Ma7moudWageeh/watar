import React from 'react';
import { useLanguage } from '../context/LanguageContext';

const STATUS_KEY_MAP = {
  ACTIVE: 'common.statuses.active',
  EXPIRED: 'common.statuses.expired',
  FROZEN: 'common.statuses.frozen',
  INACTIVE: 'common.statuses.inactive',
  'NO PLAN': 'common.statuses.noPlan',
};

/**
 * Renders consistent flat WATAR status badge for clients and subscriptions.
 */
export function getStatusBadge(status, t) {
  const norm = String(status || '').toUpperCase();
  const label = (key, fallback) => (typeof t === 'function' ? t(key) : fallback);

  switch (norm) {
    case 'ACTIVE':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
          {label(STATUS_KEY_MAP.ACTIVE, 'ACTIVE')}
        </span>
      );
    case 'EXPIRED':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-[#F43F5E]/15 text-[#F43F5E] border border-[#F43F5E]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F43F5E]" />
          {label(STATUS_KEY_MAP.EXPIRED, 'EXPIRED')}
        </span>
      );
    case 'FROZEN':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
          {label(STATUS_KEY_MAP.FROZEN, 'FROZEN')}
        </span>
      );
    case 'INACTIVE':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-[#202222] text-[#868989] border border-[#2A2C2C]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#868989]" />
          {label(STATUS_KEY_MAP.INACTIVE, 'INACTIVE')}
        </span>
      );
    case 'NO PLAN':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-[#202222] text-[#868989] border border-[#2A2C2C]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#868989]" />
          {label(STATUS_KEY_MAP['NO PLAN'], 'NO PLAN')}
        </span>
      );
  }
}

export function StatusBadge({ status }) {
  const { t } = useLanguage();
  return getStatusBadge(status, t);
}

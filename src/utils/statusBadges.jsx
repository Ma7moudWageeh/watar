import React from 'react';

/**
 * Renders consistent flat WATAR status badge for clients and subscriptions.
 */
export function getStatusBadge(status) {
  const norm = String(status || '').toUpperCase();
  switch (norm) {
    case 'ACTIVE':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
          ACTIVE
        </span>
      );
    case 'EXPIRED':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#F43F5E]/15 text-[#F43F5E] border border-[#F43F5E]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F43F5E]" />
          EXPIRED
        </span>
      );
    case 'FROZEN':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
          FROZEN
        </span>
      );
    case 'INACTIVE':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#202222] text-[#868989] border border-[#2A2C2C]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#868989]" />
          INACTIVE
        </span>
      );
    case 'NO PLAN':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#202222] text-[#868989] border border-[#2A2C2C]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#868989]" />
          NO PLAN
        </span>
      );
  }
}

export function StatusBadge({ status }) {
  return getStatusBadge(status);
}

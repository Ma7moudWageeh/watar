import React from 'react';
import { STATUS_BADGE_MAP, STATUS_LABEL_MAP } from '../utils/profileCalculations';

export const StatusBadge = ({ status }) => {
  const s = status ? String(status).toUpperCase() : '';
  const cls = STATUS_BADGE_MAP[s] || 'bg-slate-500/10 text-slate-400 border-slate-500/30';
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${cls}`}>
      {STATUS_LABEL_MAP[s] || 'No Plan'}
    </span>
  );
};

export default StatusBadge;

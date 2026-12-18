import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { STATUS_BADGE_MAP } from '../utils/profileCalculations';

const PROFILE_STATUS_KEYS = {
  ACTIVE: 'common.statuses.active',
  EXPIRING: 'common.statuses.expiring',
  EXPIRED: 'common.statuses.expired',
  FROZEN: 'common.statuses.frozen',
  PENDING: 'common.statuses.pending',
  INACTIVE: 'common.statuses.inactive',
};

export const StatusBadge = ({ status }) => {
  const { t } = useLanguage();
  const s = status ? String(status).toUpperCase() : '';
  const cls = STATUS_BADGE_MAP[s] || 'bg-slate-500/10 text-slate-400 border-slate-500/30';
  const labelKey = PROFILE_STATUS_KEYS[s] || 'common.statuses.noPlan';

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${cls}`}>
      {t(labelKey)}
    </span>
  );
};

export default StatusBadge;

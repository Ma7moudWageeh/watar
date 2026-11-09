import React from 'react';
import { Snowflake } from 'lucide-react';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { StatusBadge } from './StatusBadge';

export const ActiveSubscriptionCard = ({
  activeSub,
  onOpenFreezeModal,
  onUnfreeze,
}) => {
  if (!activeSub) return null;

  return (
    <div className="card p-5 bg-brand-panel">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-slate-400 text-xs mb-1">Active Subscription</p>
          <p className="text-white text-lg font-black font-display uppercase tracking-wider">
            {activeSub.package_title || 'Package'}
          </p>
          <p className="text-slate-400 text-sm mt-1 font-mono">
            {formatDateDDMMYYYY(activeSub.start_date)} → {formatDateDDMMYYYY(activeSub.end_date)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-slate-400 text-xs">Paid</p>
            <p className="text-[#CCFF00] font-bold text-lg">{activeSub.price} EGP</p>
          </div>
          <StatusBadge status={activeSub.status} />
        </div>
      </div>

      {/* Freeze/Unfreeze */}
      <div className="flex flex-col gap-3 mt-4 border-t border-[#2a2c2c] pt-4">
        {activeSub.status === 'frozen' && activeSub.freeze_reason && (
          <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30">
            <p className="text-[10px] font-bold uppercase tracking-widest text-sky-400 mb-1">Freeze Reason</p>
            <p className="text-sm text-sky-100">{activeSub.freeze_reason}</p>
          </div>
        )}
        <div className="flex gap-2">
          {activeSub.status === 'active' && (
            <button
              onClick={onOpenFreezeModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#CCFF00]/10 hover:bg-[#CCFF00]/20 border border-[#CCFF00]/30 text-[#CCFF00] rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
            >
              <Snowflake className="w-4 h-4" /> Freeze Membership
            </button>
          )}
          {activeSub.status === 'frozen' && (
            <button
              onClick={onUnfreeze}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_20px_rgba(6,182,212,0.5)] cursor-pointer"
            >
              <span>❄️</span>
              <span>UNFREEZE MEMBERSHIP</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActiveSubscriptionCard;

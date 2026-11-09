import React from 'react';
import { Snowflake, X } from 'lucide-react';

export const FreezeModal = ({
  isOpen,
  onClose,
  freezeMode,
  setFreezeMode,
  freezeDays,
  setFreezeDays,
  freezeReason,
  setFreezeReason,
  freezeError,
  freezing,
  onFreeze,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl shadow-2xl w-full max-w-md flex flex-col">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-white flex items-center gap-2">
            <Snowflake className="w-5 h-5 text-[#CCFF00]" />
            Freeze Membership
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-[#202222] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          {freezeError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm">
              {freezeError}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Freeze Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFreezeMode('timed')}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-colors ${
                  freezeMode === 'timed'
                    ? 'bg-[#CCFF00]/15 border-[#CCFF00] text-[#CCFF00]'
                    : 'bg-[#242626] border-[#2a2c2c] text-slate-400'
                }`}
              >
                Timed (Days)
              </button>
              <button
                type="button"
                onClick={() => setFreezeMode('indefinite')}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-colors ${
                  freezeMode === 'indefinite'
                    ? 'bg-[#CCFF00]/15 border-[#CCFF00] text-[#CCFF00]'
                    : 'bg-[#242626] border-[#2a2c2c] text-slate-400'
                }`}
              >
                Indefinite
              </button>
            </div>
            <p className="text-slate-400 text-xs">
              {freezeMode === 'timed'
                ? 'End date extends by actual days frozen (capped to N). Auto-unfreezes when the freeze period ends.'
                : 'Frozen until staff manually clicks Unfreeze. End date extends by days elapsed.'}
            </p>
          </div>

          {freezeMode === 'timed' && (
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Freeze Days</label>
              <input
                type="number"
                min="1"
                value={freezeDays}
                onChange={(e) => setFreezeDays(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors"
                placeholder="7"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Reason</label>
            <textarea
              rows={2}
              value={freezeReason}
              onChange={(e) => setFreezeReason(e.target.value)}
              placeholder="Medical, Travel, etc."
              className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors resize-none"
            />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-[#2a2c2c] bg-[#161717] flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 bg-[#202222] hover:bg-slate-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onFreeze}
            disabled={freezing}
            className="flex items-center gap-2 px-5 py-2 bg-[#CCFF00] hover:bg-[#b5e600] disabled:opacity-60 text-black font-bold rounded-xl text-sm transition-colors"
          >
            <Snowflake className="w-4 h-4" />
            {freezing ? 'Freezing…' : 'Freeze Membership'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FreezeModal;

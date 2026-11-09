import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export function RestoreConfirmModal({
  isOpen,
  onClose,
  onConfirm,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/85 backdrop-blur-sm flex items-center justify-center p-4 z-[70]">
      <div className="bg-brand-surface border border-rose-500/50 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden space-y-4">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center bg-rose-500/10">
          <h3 className="text-sm sm:text-base font-black font-display uppercase tracking-wider text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0" />
            ⚠️ DANGER: OVERWRITE EXISTING DATA
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 pt-0">
          <p className="text-slate-200 text-sm leading-relaxed">
            Restoring will replace your active database and photos with the selected backup archive. An emergency safety copy will be saved automatically before restoring. The application will restart upon completion.
          </p>

          <div className="p-3 bg-[#242626] rounded-xl border border-[#2a2c2c] text-xs text-slate-400 space-y-1">
            <p className="text-slate-300 font-semibold">• SQLite integrity check will run prior to applying changes.</p>
            <p className="text-slate-300 font-semibold">• Current database & photos will be saved to <code className="text-brand-accent">pre_restore_backup/</code>.</p>
            <p className="text-rose-400 font-semibold">• Data entered since this backup was created will be replaced.</p>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-[#2a2c2c]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-[#202222] hover:bg-slate-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-600/20 transition-all"
            >
              I Understand, Restore
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

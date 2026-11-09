import React from 'react';
import { AlertTriangle, Power, X } from 'lucide-react';

export function LinkedRecordsModal({
  modalState,
  onClose,
  onDeactivate,
}) {
  if (!modalState.isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-brand-surface border border-amber-500/40 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center bg-amber-500/10">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-amber-400 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" /> Cannot Delete Package
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 hover:bg-[#202222] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-slate-200 text-sm leading-relaxed">
            {modalState.message ||
              'Cannot permanently delete this package because it is linked to existing client subscriptions. Please deactivate it instead.'}
          </p>

          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-300">
            Tip: Deactivating a package hides it from new subscriptions while preserving historical records for existing members.
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-[#2a2c2c]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-[#202222] hover:bg-slate-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Close
            </button>
            {modalState.pkg && modalState.pkg.is_active === 1 && (
              <button
                type="button"
                onClick={() => onDeactivate(modalState.pkg)}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-xl text-sm shadow transition-colors flex items-center gap-1.5"
              >
                <Power className="w-4 h-4" /> Deactivate Package
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

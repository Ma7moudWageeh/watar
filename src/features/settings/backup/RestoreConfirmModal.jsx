import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function RestoreConfirmModal({ isOpen, onClose, onConfirm }) {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/85 flex items-center justify-center p-4 z-[70]">
      <div className="bg-brand-surface border border-rose-500/50 rounded-2xl w-full max-w-md overflow-hidden space-y-4">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center bg-rose-500/10">
          <h3 className="text-sm sm:text-base font-black font-display uppercase tracking-wider text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0" />
            {t('settingsBackup.restoreModal.title')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 pt-0">
          <p className="text-slate-200 text-sm leading-relaxed">
            {t('settingsBackup.restoreModal.body')}
          </p>

          <div className="p-3 bg-[#242626] rounded-xl border border-[#2a2c2c] text-xs text-slate-400 space-y-1">
            <p className="text-slate-300 font-semibold">• {t('settingsBackup.restoreModal.bulletIntegrity')}</p>
            <p className="text-slate-300 font-semibold">
              • {t('settingsBackup.restoreModal.bulletSafetyPrefix')}{' '}
              <code className="text-brand-accent" dir="ltr">pre_restore_backup/</code>.
            </p>
            <p className="text-rose-400 font-semibold">• {t('settingsBackup.restoreModal.bulletWarning')}</p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#2a2c2c]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-[#202222] hover:bg-slate-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all"
            >
              {t('settingsBackup.restoreModal.confirmBtn')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

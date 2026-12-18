import React from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function FactoryResetModal({
  isOpen,
  isOwner,
  phrase,
  error,
  loading,
  onPhraseChange,
  onClose,
  onConfirm,
}) {
  const { t } = useLanguage();
  if (!isOpen || !isOwner) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-[70]">
      <div className="bg-brand-surface border border-brand-danger/50 rounded-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center bg-brand-danger/10">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-brand-danger flex items-center">
            <ShieldAlert className="w-5 h-5 me-2" /> {t('settingsBackup.factoryResetModal.title')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-slate-200 text-sm leading-relaxed">
            {t('settingsBackup.factoryResetModal.body')}
          </p>
          <p className="text-slate-400 text-xs">
            {t('settingsBackup.factoryResetModal.typePrefix')}{' '}
            <span className="font-mono text-brand-danger font-bold" dir="ltr">DELETE ALL DATA</span>{' '}
            {t('settingsBackup.factoryResetModal.typeSuffix')}
          </p>
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm">
              {error}
            </div>
          )}
          <input
            type="text"
            dir="ltr"
            value={phrase}
            onChange={(e) => onPhraseChange(e.target.value)}
            placeholder="DELETE ALL DATA"
            className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-brand-danger font-mono text-start"
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-[#2a2c2c]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-[#202222] hover:bg-slate-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading || phrase !== 'DELETE ALL DATA'}
              className="px-4 py-2.5 bg-brand-danger hover:bg-red-600 disabled:opacity-40 text-white rounded-xl text-sm font-semibold"
            >
              {loading ? t('settingsBackup.factoryResetModal.resettingBtn') : t('settingsBackup.factoryResetModal.confirmBtn')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

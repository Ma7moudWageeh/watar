import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';

export function confirmDeleteClient() {
  return window.confirm('Delete this client permanently? All their records will be removed.');
}

export function DeleteClientDialog({ isOpen = false, onConfirm = () => {}, onCancel = () => {}, clientName = '' }) {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl p-6 max-w-md w-full space-y-4">
        <h3 className="text-lg font-bold text-white">{t('clients.deleteDialog.title')}</h3>
        <p className="text-sm text-slate-400">
          {t('clients.deleteDialog.confirmMessage', {
            name: clientName || t('clients.deleteDialog.thisClient'),
          })}
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-[#202222] text-white rounded-xl text-xs font-bold uppercase"
          >
            {t('common.actions.cancel')}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-rose-500 text-white rounded-xl text-xs font-bold uppercase"
          >
            {t('common.actions.delete')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteClientDialog;

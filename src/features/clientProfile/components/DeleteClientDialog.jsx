import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export const DeleteClientDialog = ({
  isOpen,
  clientName,
  purgeFinancials,
  setPurgeFinancials,
  deletingClient,
  onClose,
  onConfirmDelete,
}) => {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 text-rose-500">
          <span className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <AlertTriangle className="w-5 h-5" strokeWidth={2} />
          </span>
          <h3 className="text-lg font-bold text-slate-100">{t('clients.deleteDialog.profileTitle')}</h3>
        </div>

        <p className="text-sm text-slate-400 leading-relaxed">
          {t('clients.deleteDialog.profilePrompt', { name: clientName })}
        </p>

        <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800 space-y-2">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={purgeFinancials}
              onChange={(e) => setPurgeFinancials(e.target.checked)}
              className="mt-1 w-4 h-4 rounded border-slate-700 bg-slate-900 text-rose-600 focus:ring-rose-500"
            />
            <div className="text-xs">
              <span className="font-semibold text-slate-200 block">
                {t('clients.deleteDialog.purgeFinancialsTitle')}
              </span>
              <span className="text-slate-400">
                {t('clients.deleteDialog.purgeFinancialsDesc')}
              </span>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            disabled={deletingClient}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            {t('common.actions.cancel')}
          </button>
          <button
            onClick={onConfirmDelete}
            disabled={deletingClient}
            className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors disabled:opacity-50"
          >
            {deletingClient ? t('common.actions.deleting') : t('common.actions.confirmDelete')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteClientDialog;

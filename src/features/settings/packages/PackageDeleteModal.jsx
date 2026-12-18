import React from 'react';
import { Trash2, X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { localizePackageName } from '../../../utils/localizePackageName';

export function PackageDeleteModal({
  isOpen,
  pkgToDelete,
  isOwner,
  deleteLoading,
  onClose,
  onConfirm,
  onConfirmDelete = onConfirm,
}) {
  const { t, lang } = useLanguage();
  if (!isOpen || !pkgToDelete || !isOwner) return null;

  const handleConfirm = onConfirmDelete || onConfirm;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-brand-surface border border-brand-danger/40 rounded-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center bg-brand-danger/10">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-brand-danger flex items-center gap-2">
            <Trash2 className="w-5 h-5" /> {t('settings.packages.deleteTitle')}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 hover:bg-[#202222] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-slate-200 text-sm leading-relaxed">{t('settings.packages.deletePrompt')}</p>
          <div className="p-3 bg-[#161717] rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <div className="font-bold text-white text-sm">{localizePackageName(pkgToDelete.title, lang)}</div>
              <div className="text-xs text-slate-400 watar-numeric">
                {t('settings.packages.daysUnit', { days: pkgToDelete.duration_days })} •{' '}
                {Number(pkgToDelete.default_price).toFixed(2)} {t('common.currency')}
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                pkgToDelete.is_active === 1
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}
            >
              {pkgToDelete.is_active === 1 ? t('common.statuses.active') : t('common.statuses.inactive')}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#2a2c2c]">
            <button
              type="button"
              disabled={deleteLoading}
              onClick={onClose}
              className="px-4 py-2.5 bg-[#202222] hover:bg-slate-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="button"
              disabled={deleteLoading}
              onClick={handleConfirm}
              className="px-4 py-2.5 bg-brand-danger hover:bg-red-600 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"
            >
              {deleteLoading ? (
                t('common.actions.deleting')
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  {t('common.actions.confirmDelete')}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

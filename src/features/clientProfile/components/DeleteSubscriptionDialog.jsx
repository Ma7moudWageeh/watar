import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';

export const DeleteSubscriptionDialog = ({
  subscription,
  voidingSub,
  onClose,
  onConfirmDelete,
}) => {
  const { t, lang } = useLanguage();
  if (!subscription) return null;

  const paidAmount = subscription.paid_amount !== undefined && subscription.paid_amount !== null
    ? subscription.paid_amount
    : subscription.price || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 text-rose-500">
          <span className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <AlertTriangle className="w-5 h-5" strokeWidth={2} />
          </span>
          <h3 className="text-lg font-bold text-slate-100">{t('clients.modals.deleteSubTitle')}</h3>
        </div>

        <p className="text-sm text-slate-400 leading-relaxed">
          {t('clients.modals.deleteSubPrompt', { title: localizePackageName(subscription.package_title, lang) || t('clients.profile.packageFallback') })}
        </p>

        <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1.5 watar-numeric">
          <p>
            • {t('clients.modals.deleteSubPeriod', {
              start: formatDateDDMMYYYY(subscription.start_date),
              end: formatDateDDMMYYYY(subscription.end_date),
            })}
          </p>
          <p>• {t('clients.modals.deleteSubPaid', { amount: paidAmount })}</p>
          <p>• {t('clients.modals.deleteSubRollback')}</p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={voidingSub}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            {t('common.actions.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirmDelete}
            disabled={voidingSub}
            className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            {voidingSub ? t('common.actions.deleting') : t('common.actions.confirmDelete')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteSubscriptionDialog;

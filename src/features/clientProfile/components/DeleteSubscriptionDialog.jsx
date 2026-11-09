import React from 'react';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';

export const DeleteSubscriptionDialog = ({
  subscription,
  voidingSub,
  onClose,
  onConfirmDelete,
}) => {
  if (!subscription) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-3 text-rose-500">
          <span className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xl">⚠️</span>
          <h3 className="text-lg font-bold text-slate-100">Delete Subscription</h3>
        </div>

        <p className="text-sm text-slate-400 leading-relaxed">
          Are you sure you want to delete this subscription (
          <strong className="text-slate-200">{subscription.package_title || 'Subscription'}</strong>)? This action cannot be undone.
        </p>

        <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1.5">
          <p>
            • Period:{' '}
            <span className="font-mono text-slate-300">{formatDateDDMMYYYY(subscription.start_date)}</span> to{' '}
            <span className="font-mono text-slate-300">{formatDateDDMMYYYY(subscription.end_date)}</span>
          </p>
          <p>
            • Paid Amount:{' '}
            <span className="text-[#CCFF00] font-semibold">
              {subscription.paid_amount !== undefined && subscription.paid_amount !== null
                ? subscription.paid_amount
                : subscription.price || 0}{' '}
              EGP
            </span>{' '}
            will be deducted from Today's Revenue and financial reports.
          </p>
          <p>• Athlete active dates and status will roll back to the previous subscription or clear to no plan.</p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={voidingSub}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmDelete}
            disabled={voidingSub}
            className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors shadow-lg shadow-rose-600/20 disabled:opacity-50 cursor-pointer"
          >
            {voidingSub ? 'Deleting...' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteSubscriptionDialog;

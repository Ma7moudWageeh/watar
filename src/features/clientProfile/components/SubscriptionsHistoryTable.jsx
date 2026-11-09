import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { StatusBadge } from './StatusBadge';

export const SubscriptionsHistoryTable = ({
  subscriptionHistory = [],
  canDeleteSub,
  onEditSub,
  onDeleteSub,
}) => {
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-left text-sm border-collapse">
        <thead>
          <tr className="bg-[#202222]/60 text-slate-400 text-xs uppercase tracking-wider">
            <th className="px-5 py-3 font-medium">Package</th>
            <th className="px-5 py-3 font-medium">Start</th>
            <th className="px-5 py-3 font-medium">End</th>
            <th className="px-5 py-3 font-medium">Price</th>
            <th className="px-5 py-3 font-medium">Paid</th>
            <th className="px-5 py-3 font-medium">Remaining</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">
              ACTIONS
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {subscriptionHistory.length > 0 ? (
            subscriptionHistory.map((sub) => (
              <tr key={sub.id} className="hover:bg-[#202222]/20 transition-colors">
                <td className="px-5 py-3.5 font-medium text-white">{sub.package_title || '—'}</td>
                <td className="px-5 py-3.5 text-slate-300 font-mono">{formatDateDDMMYYYY(sub.start_date)}</td>
                <td className="px-5 py-3.5 text-slate-300 font-mono">{formatDateDDMMYYYY(sub.end_date)}</td>
                <td className="px-5 py-3.5 text-white font-semibold">{sub.price || 0} EGP</td>
                <td className="px-5 py-3.5 text-[#CCFF00] font-semibold">
                  {sub.paid_amount !== undefined && sub.paid_amount !== null ? sub.paid_amount : (sub.price || 0)} EGP
                </td>
                <td className="px-5 py-3.5 font-semibold">
                  {Number(sub.remaining_amount) > 0 ? (
                    <span className="text-amber-400 font-bold">{sub.remaining_amount} EGP</span>
                  ) : (
                    <span className="text-slate-500 font-normal">0 EGP</span>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={sub.status} />
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {/* Edit Button: Visible to BOTH Owner and Reception */}
                    <button
                      type="button"
                      onClick={() => onEditSub(sub)}
                      title="Edit Subscription (تعديل)"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#CCFF00] hover:bg-[#CCFF00]/10 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    {/* Delete Button: Visible ONLY to Owner */}
                    {canDeleteSub && (
                      <button
                        type="button"
                        onClick={() => onDeleteSub(sub.id)}
                        title="Delete Subscription (حذف)"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                No subscriptions yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default SubscriptionsHistoryTable;

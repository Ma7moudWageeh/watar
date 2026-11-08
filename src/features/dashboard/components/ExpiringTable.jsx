import React from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { WhatsAppSingleButton } from '../../../components/common/WhatsAppButton';
import { calculateDaysRemaining } from '../../../utils/dateFormat';
import { timeLeftLabel } from '../utils/dashboardMetrics';

export const ExpiringTable = ({
  isOwner,
  loading,
  expiringClients = [],
  onNavigateToClient,
  onOpenRenewModal
}) => {
  return (
    <div id="alerts-widget" className={`${isOwner ? 'lg:col-span-2' : 'col-span-full w-full'} card overflow-hidden flex flex-col`}>
      <div className="border-b border-[#2a2c2c] bg-[#161717] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-orange-500 font-bold tracking-wide text-sm">
          <Clock className="w-4 h-4 text-orange-500" />
          <span>EXPIRING SOON</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-orange-500/10 text-orange-500 border border-orange-500/20">
            {expiringClients.length}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400 font-bold uppercase tracking-wider text-sm">Loading alerts...</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#202222] text-slate-400 text-xs uppercase tracking-widest font-black border-b border-[#2a2c2c]">
                <th className="px-5 py-4">Member</th>
                <th className="px-5 py-4">Package</th>
                <th className="px-5 py-4">Time Left</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2c2c] text-sm">
              {expiringClients.map((sub) => {
                const endDate = sub.end_date || sub.subscription_end || sub.latest_end_date;
                const daysLeft = calculateDaysRemaining(endDate) ?? (sub.days_remaining !== undefined ? sub.days_remaining : sub.days_left);
                return (
                  <tr
                    key={sub.id}
                    onClick={() => onNavigateToClient?.(sub.client_id)}
                    className="cursor-pointer hover:bg-white/5 transition-colors"
                  >
                    <td className="px-5 py-4 font-bold text-white">
                      {sub.client_name} <span className="text-slate-500 text-xs font-mono ml-1">({sub.client_code})</span>
                    </td>
                    <td className="px-5 py-4 text-slate-300 font-medium">{sub.package_title}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-500/10 text-orange-500 border border-orange-500/30 shadow-[0_0_8px_rgba(249,115,22,0.2)]">
                        {timeLeftLabel(daysLeft)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <WhatsAppSingleButton
                          client={{ ...sub, name: sub.client_name, phone: sub.client_phone }}
                          context="EXPIRING"
                          disabled={!sub.client_phone}
                          size="md"
                        />
                        <button
                          onClick={(e) => { e.stopPropagation(); onOpenRenewModal?.(sub); }}
                          className="inline-flex items-center px-4 py-2 bg-[#CCFF00] text-black hover:bg-[#b8e600] active:scale-95 rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                        >
                          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Renew
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {expiringClients.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500 font-bold uppercase tracking-widest text-xs">
                    No memberships expiring soon.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ExpiringTable;

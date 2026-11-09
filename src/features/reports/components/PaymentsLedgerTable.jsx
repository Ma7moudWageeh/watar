import React from 'react';
import { Printer } from 'lucide-react';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';

export function PaymentsLedgerTable({ payments, onPrintReceipt }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#202222]/50 text-slate-300 text-sm">
            <th className="px-6 py-4 font-medium">Date</th>
            <th className="px-6 py-4 font-medium">Client</th>
            <th className="px-6 py-4 font-medium">Type / Package</th>
            <th className="px-6 py-4 font-medium">Note</th>
            <th className="px-6 py-4 font-medium text-right">Amount</th>
            <th className="px-6 py-4 font-medium text-right">Receipt</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {payments.map((p) => (
            <tr key={p.id} className="hover:bg-[#202222]/20 transition-colors">
              <td className="px-6 py-4 text-slate-400 text-sm font-mono">{formatDateDDMMYYYY(p.paid_at) || '-'}</td>
              <td className="px-6 py-4 font-medium text-white">
                {p.client_name || 'Client'} <span className="text-slate-500 text-xs font-mono">({p.client_code})</span>
              </td>
              <td className="px-6 py-4 text-slate-300 capitalize">{p.package_title || p.type}</td>
              <td className="px-6 py-4 text-slate-400 text-sm">{p.note || '-'}</td>
              <td className="px-6 py-4 text-right font-bold text-brand-success">+{p.amount.toFixed(2)} EGP</td>
              <td className="px-6 py-4 text-right">
                <button
                  onClick={() => onPrintReceipt(p)}
                  className="p-1.5 bg-[#202222] hover:bg-[#242626] text-brand-accent rounded-xl transition-colors border border-[#2a2c2c]"
                  title="Print Thermal Receipt"
                >
                  <Printer className="w-4 h-4" />
                </button>
              </td>
            </tr>
          ))}
          {payments.length === 0 && (
            <tr>
              <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                No payments found for selected timeframe.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

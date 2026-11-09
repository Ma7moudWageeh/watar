import React, { useState } from 'react';
import { Edit2, X, AlertCircle } from 'lucide-react';
import { addDays } from '../../../utils/dateFormat';
import DateInput from '../../../components/DateInput';

export const EditSubscriptionModal = ({
  subscription,
  packages = [],
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState({
    package_id: subscription?.package_id
      ? subscription.package_id.toString()
      : (subscription?.plan_id ? subscription.plan_id.toString() : ''),
    start_date: subscription?.start_date || '',
    end_date: subscription?.end_date || '',
    price: subscription?.price !== undefined && subscription?.price !== null ? subscription.price.toString() : '',
    paid_amount: subscription?.paid_amount !== undefined && subscription?.paid_amount !== null ? subscription.paid_amount.toString() : '',
    note: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const cleanPrice = Number(parseFloat(form.price || 0).toFixed(2));
  const cleanPaid = Number(parseFloat(form.paid_amount || 0).toFixed(2));
  const planPrice = Math.max(0, cleanPrice);
  const paidAmount = Math.max(0, cleanPaid);
  const remainingAmount = Math.max(0, Number((planPrice - paidAmount).toFixed(2)));

  const handlePkgSelect = (id) => {
    const p = packages.find((item) => item.id.toString() === id);
    const newPrice = p ? p.default_price.toString() : form.price;
    let newEndDate = form.end_date;
    if (form.start_date && p?.duration_days) {
      newEndDate = addDays(form.start_date, p.duration_days - 1);
    }
    setForm((prev) => ({
      ...prev,
      package_id: id,
      price: newPrice,
      paid_amount: prev.paid_amount === prev.price ? newPrice : prev.paid_amount,
      end_date: newEndDate,
    }));
  };

  const handleStartDateChange = (iso) => {
    const p = packages.find((item) => item.id.toString() === form.package_id);
    const duration = p ? p.duration_days : (subscription?.duration_days || 30);
    const newEndDate = iso ? addDays(iso, duration - 1) : form.end_date;
    setForm((prev) => ({
      ...prev,
      start_date: iso,
      end_date: newEndDate,
    }));
  };

  const submit = async () => {
    setError('');
    if (!form.package_id) {
      setError('Please select a membership package.');
      return;
    }
    if (!form.start_date) {
      setError('Start date is required.');
      return;
    }
    if (!form.end_date) {
      setError('End date is required.');
      return;
    }
    if (form.price === '' || isNaN(cleanPrice) || cleanPrice < 0) {
      setError('Valid price is required.');
      return;
    }
    if (form.paid_amount === '' || isNaN(cleanPaid) || cleanPaid < 0) {
      setError('Valid paid amount is required.');
      return;
    }

    setSaving(true);
    try {
      const res = await onSave({
        subscriptionId: subscription.id,
        clientId: subscription.client_id,
        package_id: parseInt(form.package_id, 10),
        plan_id: parseInt(form.package_id, 10),
        startDate: form.start_date,
        endDate: form.end_date,
        price: planPrice,
        paidAmount: paidAmount,
        note: form.note || undefined,
      });

      setSaving(false);
      if (res?.error) {
        setError(res.error);
      }
    } catch (err) {
      setSaving(false);
      setError(err.message || 'Failed to update subscription.');
    }
  };

  return (
    <div className="fixed inset-0 bg-[#111111]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl shadow-2xl w-full max-w-md flex flex-col">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-white flex items-center gap-2">
            <Edit2 className="w-5 h-5 text-[#CCFF00]" />
            Edit Subscription
          </h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-[#202222] rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Package Selection */}
          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Plan / Package *</label>
            <select
              value={form.package_id}
              onChange={(e) => handlePkgSelect(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
            >
              <option value="">Select package…</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.duration_days}d) — {p.default_price} EGP
                </option>
              ))}
            </select>
          </div>

          {/* Dates: Start & End */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Start Date *</label>
              <DateInput
                value={form.start_date}
                onChange={handleStartDateChange}
                className="w-full px-3 py-2 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">End Date *</label>
              <DateInput
                value={form.end_date}
                onChange={(iso) => setForm((p) => ({ ...p, end_date: iso }))}
                className="w-full px-3 py-2 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors font-mono text-sm"
              />
            </div>
          </div>

          {/* Pricing: Price & Paid Amount */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Price (EGP) *</label>
              <input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({
                    ...p,
                    price: val,
                    paid_amount: p.paid_amount === p.price ? val : p.paid_amount,
                  }));
                }}
                className="w-full px-3 py-2 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Paid Amount (EGP) *</label>
              <input
                type="number"
                step="0.01"
                value={form.paid_amount}
                onChange={(e) => setForm((p) => ({ ...p, paid_amount: e.target.value }))}
                className="w-full px-3 py-2 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
              />
            </div>
          </div>

          {/* Pricing Breakdown Card */}
          <div className="p-3 bg-[#242626] border border-[#2a2c2c] rounded-xl space-y-1 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Subscription Price:</span>
              <span className="font-semibold text-white">{planPrice} EGP</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Paid to Date:</span>
              <span className="font-semibold text-[#CCFF00]">{paidAmount} EGP</span>
            </div>
            <div className={`flex justify-between border-t border-[#2a2c2c] pt-1 ${remainingAmount > 0 ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
              <span>Remaining Balance / Debt:</span>
              <span>{remainingAmount} EGP</span>
            </div>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Adjustment Note (optional)</label>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              placeholder="e.g. Upgraded package, date correction"
              className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#2a2c2c] bg-[#161717]/40 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-[#202222] hover:bg-slate-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] disabled:opacity-60 rounded-xl text-sm transition-colors cursor-pointer"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditSubscriptionModal;

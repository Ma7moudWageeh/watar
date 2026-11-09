import React from 'react';
import { X, AlertCircle, CheckSquare, Square, Calendar, Printer } from 'lucide-react';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import DateInput from '../../../components/DateInput';

/**
 * AddClientModal: modal dialog for creating a new client with optional initial membership.
 */
export function AddClientModal({
  isOpen = false,
  onClose = () => {},
  clientFormData,
  setClientFormData,
  addInitialMembership = false,
  setAddInitialMembership = () => {},
  subFormData,
  setSubFormData,
  packages = [],
  handlePackageSelect = () => {},
  endDatePreview = null,
  formError = '',
  submitting = false,
  onSubmit = () => {},
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#2a2c2c] bg-[#161717] flex justify-between items-center flex-shrink-0">
          <h3 className="text-lg font-black font-display tracking-wider uppercase text-white">
            Add New Client
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-white hover:bg-[#2a2c2c] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          {formError && (
            <div className="flex items-start gap-3 bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] p-3 rounded-xl text-xs font-bold uppercase tracking-wider">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {formError}
            </div>
          )}

          {/* ── Personal Details ── */}
          <div>
            <h4 className="text-xs font-black text-[#CCFF00] uppercase tracking-widest mb-4">Personal Details</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  Full Name <span className="text-[#CCFF00]">*</span>
                </label>
                <input
                  type="text"
                  value={clientFormData.name}
                  onChange={(e) => setClientFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Ahmed Mohamed"
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  Phone <span className="text-[#CCFF00]">*</span>
                </label>
                <input
                  type="text"
                  value={clientFormData.phone}
                  onChange={(e) => setClientFormData((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="e.g. 01012345678"
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Date of Birth</label>
                <DateInput
                  value={clientFormData.birth_date}
                  onChange={(iso) => setClientFormData((p) => ({ ...p, birth_date: iso }))}
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Village / Area</label>
                <input
                  type="text"
                  value={clientFormData.area}
                  onChange={(e) => setClientFormData((p) => ({ ...p, area: e.target.value }))}
                  placeholder="e.g. Nasr City"
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Height (cm)</label>
                <input
                  type="number"
                  value={clientFormData.height_cm}
                  onChange={(e) => setClientFormData((p) => ({ ...p, height_cm: e.target.value }))}
                  placeholder="175"
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={clientFormData.weight_kg}
                  onChange={(e) => setClientFormData((p) => ({ ...p, weight_kg: e.target.value }))}
                  placeholder="80.5"
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Other Sports</label>
                <input
                  type="text"
                  value={clientFormData.other_sports}
                  onChange={(e) => setClientFormData((p) => ({ ...p, other_sports: e.target.value }))}
                  placeholder="Swimming, Football..."
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Injuries</label>
                <input
                  type="text"
                  value={clientFormData.injuries}
                  onChange={(e) => setClientFormData((p) => ({ ...p, injuries: e.target.value }))}
                  placeholder="Knee surgery..."
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                />
              </div>
            </div>

            {/* Medical conditions checkbox */}
            <button
              type="button"
              onClick={() => setClientFormData((p) => ({ ...p, has_conditions: !p.has_conditions }))}
              className="mt-4 flex items-center gap-3 text-slate-400 hover:text-white transition-colors group"
            >
              {clientFormData.has_conditions
                ? <CheckSquare className="w-5 h-5 text-[#EF4444]" />
                : <Square className="w-5 h-5 text-[#2a2c2c] group-hover:text-slate-500" />}
              <span className="text-xs font-bold uppercase tracking-widest">Has medical conditions</span>
            </button>

            {clientFormData.has_conditions && (
              <div className="mt-3 space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Medical Details</label>
                <textarea
                  rows={2}
                  value={clientFormData.medical_details}
                  onChange={(e) => setClientFormData((p) => ({ ...p, medical_details: e.target.value }))}
                  placeholder="Describe the medical condition..."
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#EF4444] transition-colors resize-none"
                />
              </div>
            )}

            <div className="mt-4 space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Internal Notes</label>
              <textarea
                rows={2}
                value={clientFormData.notes}
                onChange={(e) => setClientFormData((p) => ({ ...p, notes: e.target.value }))}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors resize-none"
              />
            </div>
          </div>

          {/* ── Initial Membership (only for new clients) ── */}
          <div className="border-t border-[#2a2c2c] pt-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-black text-[#8B5CF6] uppercase tracking-widest">
                Initial Subscription <span className="text-slate-600 font-bold ml-2">(Optional)</span>
              </h4>
              <button
                type="button"
                onClick={() => setAddInitialMembership((p) => !p)}
                className={`relative w-10 h-5 rounded-full transition-colors focus:outline-none ${
                  addInitialMembership ? 'bg-[#8B5CF6]' : 'bg-[#2a2c2c]'
                }`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  addInitialMembership ? 'translate-x-5' : 'translate-x-0'
                }`} />
              </button>
            </div>

            {addInitialMembership && (
              <div className="bg-[#161717] border border-[#2a2c2c] rounded p-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 col-span-2">
                    <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Package</label>
                    <select
                      value={subFormData.package_id}
                      onChange={(e) => handlePackageSelect(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#8B5CF6] transition-colors uppercase"
                    >
                      <option value="">SELECT A PLAN...</option>
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.title} ({pkg.duration_days} DAYS) — {pkg.default_price} EGP
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Start Date</label>
                    <DateInput
                      value={subFormData.start_date}
                      onChange={(iso) => setSubFormData((p) => ({ ...p, start_date: iso }))}
                      className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Price (EGP)</label>
                    <input
                      type="number"
                      value={subFormData.price}
                      onChange={(e) => setSubFormData((p) => ({ ...p, price: e.target.value }))}
                      placeholder="0"
                      className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#8B5CF6] transition-colors font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Paid (EGP)</label>
                    <input
                      type="number"
                      value={subFormData.paid_amount}
                      onChange={(e) => setSubFormData((p) => ({ ...p, paid_amount: e.target.value }))}
                      placeholder="0"
                      className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#8B5CF6] transition-colors font-mono"
                    />
                  </div>
                </div>

                {/* Visual Pricing Summary Box */}
                <div className="p-3 bg-[#242626] border border-[#2a2c2c] rounded-xl space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Package Price:</span>
                    <span className="font-mono text-white font-bold">{Number(subFormData.price || 0)} EGP</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Paid Amount:</span>
                    <span className="font-mono text-emerald-400 font-bold">
                      {Number(subFormData.paid_amount !== '' && subFormData.paid_amount !== undefined ? subFormData.paid_amount : subFormData.price || 0)} EGP
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400 border-t border-[#2a2c2c] pt-1.5">
                    <span>Remaining Debt:</span>
                    <span className={`font-mono ${Math.max(0, Number(subFormData.price || 0) - Number(subFormData.paid_amount !== '' && subFormData.paid_amount !== undefined ? subFormData.paid_amount : subFormData.price || 0)) > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}`}>
                      {Math.max(0, Number(subFormData.price || 0) - Number(subFormData.paid_amount !== '' && subFormData.paid_amount !== undefined ? subFormData.paid_amount : subFormData.price || 0))} EGP
                    </span>
                  </div>
                </div>

                {endDatePreview && (
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#CCFF00] bg-[#CCFF00]/10 border border-[#CCFF00]/20 px-3 py-2 rounded">
                    <Calendar className="w-4 h-4 flex-shrink-0" />
                    Ends on: {formatDateDDMMYYYY(endDatePreview)}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer buttons */}
        <div className="px-6 py-4 border-t border-[#2a2c2c] bg-[#161717] flex justify-end gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-[#202222] hover:bg-[#2a2c2c] text-white border border-[#2a2c2c] rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Cancel
          </button>

          {addInitialMembership ? (
            <button
              type="button"
              disabled={submitting}
              onClick={(e) => onSubmit(e, true)}
              className="px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7c3aed] disabled:opacity-60 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#8B5CF6]/20 transition-all active:scale-95 flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              {submitting ? 'Saving…' : 'Save & Print Receipt'}
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={(e) => onSubmit(e, false)}
              className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] disabled:opacity-60 text-black rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-[#CCFF00]/20 transition-all active:scale-95"
            >
              {submitting ? 'Processing…' : 'Create Record'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default AddClientModal;

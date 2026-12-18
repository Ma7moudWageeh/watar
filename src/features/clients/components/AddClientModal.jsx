import React from 'react';
import { X, AlertCircle, CheckSquare, Square, Printer } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import DateInput from '../../../components/DateInput';
import InitialSubscriptionSection from './InitialSubscriptionSection';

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
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl w-full max-w-2xl flex flex-col max-h-[92vh]">
        <div className="px-6 py-5 border-b border-[#2a2c2c] bg-[#161717] flex justify-between items-center flex-shrink-0">
          <h3 className="text-lg font-black font-display tracking-wider uppercase text-white">
            {t('clients.form.addTitle')}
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

          <div>
            <h4 className="text-xs font-black text-[#CCFF00] uppercase tracking-widest mb-4">
              {t('clients.form.personalDetails')}
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.fullName')} <span className="text-[#CCFF00]">*</span>
                </label>
                <input
                  type="text"
                  value={clientFormData.name}
                  onChange={(e) => setClientFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder={t('clients.form.fullNamePlaceholder')}
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.phone')} <span className="text-[#CCFF00]">*</span>
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={clientFormData.phone}
                  onChange={(e) => setClientFormData((p) => ({ ...p, phone: e.target.value }))}
                  placeholder={t('clients.form.phonePlaceholder')}
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono text-start"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.dateOfBirth')}
                </label>
                <DateInput
                  value={clientFormData.birth_date}
                  onChange={(iso) => setClientFormData((p) => ({ ...p, birth_date: iso }))}
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.area')}
                </label>
                <input
                  type="text"
                  value={clientFormData.area}
                  onChange={(e) => setClientFormData((p) => ({ ...p, area: e.target.value }))}
                  placeholder={t('clients.form.areaPlaceholder')}
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.heightCm')}
                </label>
                <input
                  type="number"
                  value={clientFormData.height_cm}
                  onChange={(e) => setClientFormData((p) => ({ ...p, height_cm: e.target.value }))}
                  placeholder="175"
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.weightKg')}
                </label>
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
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.otherSports')}
                </label>
                <input
                  type="text"
                  value={clientFormData.other_sports}
                  onChange={(e) => setClientFormData((p) => ({ ...p, other_sports: e.target.value }))}
                  placeholder={t('clients.form.otherSportsPlaceholder')}
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.injuries')}
                </label>
                <input
                  type="text"
                  value={clientFormData.injuries}
                  onChange={(e) => setClientFormData((p) => ({ ...p, injuries: e.target.value }))}
                  placeholder={t('clients.form.injuriesPlaceholder')}
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setClientFormData((p) => ({ ...p, has_conditions: !p.has_conditions }))}
              className="mt-4 flex items-center gap-3 text-slate-400 hover:text-white transition-colors group"
            >
              {clientFormData.has_conditions
                ? <CheckSquare className="w-5 h-5 text-[#EF4444]" />
                : <Square className="w-5 h-5 text-[#2a2c2c] group-hover:text-slate-500" />}
              <span className="text-xs font-bold uppercase tracking-widest">{t('clients.form.hasConditions')}</span>
            </button>

            {clientFormData.has_conditions && (
              <div className="mt-3 space-y-1.5">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  {t('clients.form.medicalDetails')}
                </label>
                <textarea
                  rows={2}
                  value={clientFormData.medical_details}
                  onChange={(e) => setClientFormData((p) => ({ ...p, medical_details: e.target.value }))}
                  placeholder={t('clients.form.medicalDetailsPlaceholder')}
                  className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#EF4444] transition-colors resize-none"
                />
              </div>
            )}

            <div className="mt-4 space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                {t('clients.form.internalNotes')}
              </label>
              <textarea
                rows={2}
                value={clientFormData.notes}
                onChange={(e) => setClientFormData((p) => ({ ...p, notes: e.target.value }))}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors resize-none"
              />
            </div>
          </div>

          <InitialSubscriptionSection
            addInitialMembership={addInitialMembership}
            setAddInitialMembership={setAddInitialMembership}
            subFormData={subFormData}
            setSubFormData={setSubFormData}
            packages={packages}
            handlePackageSelect={handlePackageSelect}
            endDatePreview={endDatePreview}
          />
        </div>

        <div className="px-6 py-4 border-t border-[#2a2c2c] bg-[#161717] flex justify-end gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-[#202222] hover:bg-[#2a2c2c] text-white border border-[#2a2c2c] rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
          >
            {t('common.actions.cancel')}
          </button>
          {addInitialMembership ? (
            <button
              type="button"
              disabled={submitting}
              onClick={(e) => onSubmit(e, true)}
              className="px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7c3aed] disabled:opacity-60 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all active:scale-95 flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              {submitting ? t('common.actions.saving') : t('clients.form.saveAndPrintReceipt')}
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={(e) => onSubmit(e, false)}
              className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] disabled:opacity-60 text-black rounded-xl text-xs font-black uppercase tracking-wider transition-all active:scale-95"
            >
              {submitting ? t('common.actions.processing') : t('clients.form.createRecord')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default AddClientModal;

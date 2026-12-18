import React, { useState } from 'react';
import { X, AlertCircle, CheckSquare, Square } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import DateInput from '../../../components/DateInput';

const EditClientFormField = ({ label, value, onChange, type = 'text', placeholder = '', dir }) => (
  <div className="space-y-1.5">
    <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">{label}</label>
    {type === 'date' ? (
      <DateInput
        value={value}
        onChange={onChange}
        className="w-full px-3 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm font-mono"
      />
    ) : (
      <input
        type={type}
        dir={dir}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm text-start"
      />
    )}
  </div>
);

export const EditClientModal = ({ client, onClose, onSave }) => {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    name: client.name || '',
    phone: client.phone || '',
    birth_date: client.date_of_birth || '',
    height_cm: client.height_cm || '',
    weight_kg: client.weight_kg || '',
    area: client.area || '',
    other_sports: client.other_sports || '',
    injuries: client.injuries || '',
    has_conditions: !!client.has_conditions,
    medical_details: client.medical_details || '',
    notes: client.notes || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError('');
    if (!form.name.trim() || !form.phone.trim()) {
      setError(t('clients.form.errNamePhoneRequired'));
      return;
    }
    setSaving(true);
    const res = await onSave({
      id: client.id,
      name: form.name,
      phone: form.phone,
      date_of_birth: form.birth_date || null,
      height_cm: parseFloat(form.height_cm) || 0,
      weight_kg: parseFloat(form.weight_kg) || 0,
      area: form.area || null,
      other_sports: form.other_sports || null,
      injuries: form.injuries || null,
      has_conditions: form.has_conditions ? 1 : 0,
      medical_details: form.medical_details || null,
      notes: form.notes || null,
    });
    setSaving(false);
    if (res?.error) setError(res.error);
  };

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center flex-shrink-0">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
            {t('clients.form.editSimpleTitle')}
          </h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-[#202222] rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <EditClientFormField
              label={`${t('clients.form.fullName')} *`}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
            <EditClientFormField
              label={`${t('clients.form.phone')} *`}
              dir="ltr"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
            <EditClientFormField
              label={t('clients.form.dateOfBirth')}
              value={form.birth_date}
              type="date"
              onChange={(iso) => setForm((p) => ({ ...p, birth_date: iso }))}
            />
            <EditClientFormField
              label={t('clients.form.area')}
              value={form.area}
              placeholder={t('clients.form.areaPlaceholder')}
              onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
            />
            <EditClientFormField
              label={t('clients.form.heightCm')}
              value={form.height_cm}
              type="number"
              placeholder="175"
              onChange={(e) => setForm((p) => ({ ...p, height_cm: e.target.value }))}
            />
            <EditClientFormField
              label={t('clients.form.weightKg')}
              value={form.weight_kg}
              type="number"
              placeholder="80"
              onChange={(e) => setForm((p) => ({ ...p, weight_kg: e.target.value }))}
            />
            <EditClientFormField
              label={t('clients.form.otherSports')}
              value={form.other_sports}
              placeholder={t('clients.form.otherSportsPlaceholder')}
              onChange={(e) => setForm((p) => ({ ...p, other_sports: e.target.value }))}
            />
            <EditClientFormField
              label={t('clients.form.injuries')}
              value={form.injuries}
              placeholder={t('clients.form.injuriesPlaceholder')}
              onChange={(e) => setForm((p) => ({ ...p, injuries: e.target.value }))}
            />
          </div>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, has_conditions: !p.has_conditions }))}
            className="flex items-center gap-3 text-slate-300 hover:text-white transition-colors"
          >
            {form.has_conditions ? (
              <CheckSquare className="w-5 h-5 text-[#CCFF00]" />
            ) : (
              <Square className="w-5 h-5 text-slate-500" />
            )}
            <span className="text-[10px] font-bold uppercase tracking-widest">{t('clients.form.hasConditions')}</span>
          </button>
          {form.has_conditions && (
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
                {t('clients.form.medicalDetails')}
              </label>
              <textarea
                rows={2}
                value={form.medical_details}
                onChange={(e) => setForm((p) => ({ ...p, medical_details: e.target.value }))}
                className="w-full px-3 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm resize-none"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
              {t('clients.form.internalNotes')}
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full px-3 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm resize-none"
            />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-[#2a2c2c] bg-[#161717]/40 flex justify-end gap-3 flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2.5 bg-[#202222] hover:bg-slate-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
          >
            {t('common.actions.cancel')}
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="px-5 py-2 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] disabled:opacity-60 rounded-xl text-sm transition-colors"
          >
            {saving ? t('common.actions.saving') : t('common.actions.saveChanges')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditClientModal;

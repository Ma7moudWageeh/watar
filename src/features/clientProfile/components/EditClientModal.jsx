import React, { useState } from 'react';
import { X, AlertCircle, CheckSquare, Square } from 'lucide-react';
import DateInput from '../../../components/DateInput';

const EditClientFormField = ({ label, value, onChange, type = 'text', placeholder = '' }) => (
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
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
      />
    )}
  </div>
);

export const EditClientModal = ({ client, onClose, onSave }) => {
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
      setError('Name and Phone are required.');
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
    if (res?.error) {
      setError(res.error);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#111111]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center flex-shrink-0">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">Edit Client</h3>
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
              label="Full Name *"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
            <EditClientFormField
              label="Phone *"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
            <EditClientFormField
              label="Date of Birth"
              value={form.birth_date}
              type="date"
              onChange={(iso) => setForm((p) => ({ ...p, birth_date: iso }))}
            />
            <EditClientFormField
              label="Village / Area"
              value={form.area}
              placeholder="e.g. Nasr City"
              onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
            />
            <EditClientFormField
              label="Height (cm)"
              value={form.height_cm}
              type="number"
              placeholder="175"
              onChange={(e) => setForm((p) => ({ ...p, height_cm: e.target.value }))}
            />
            <EditClientFormField
              label="Weight (kg)"
              value={form.weight_kg}
              type="number"
              placeholder="80"
              onChange={(e) => setForm((p) => ({ ...p, weight_kg: e.target.value }))}
            />
            <EditClientFormField
              label="Other Sports"
              value={form.other_sports}
              placeholder="Swimming, Football…"
              onChange={(e) => setForm((p) => ({ ...p, other_sports: e.target.value }))}
            />
            <EditClientFormField
              label="Injuries"
              value={form.injuries}
              placeholder="Knee surgery 2022…"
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
            <span className="text-[10px] font-bold uppercase tracking-widest">Has medical conditions</span>
          </button>
          {form.has_conditions && (
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Medical Details</label>
              <textarea
                rows={2}
                value={form.medical_details}
                onChange={(e) => setForm((p) => ({ ...p, medical_details: e.target.value }))}
                className="w-full px-3 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm resize-none"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Internal Notes</label>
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
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="px-5 py-2 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] disabled:opacity-60 text-black rounded-xl text-sm font-semibold transition-colors"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditClientModal;

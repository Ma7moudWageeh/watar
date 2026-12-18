import React, { useState } from 'react';
import { X, AlertCircle, Calendar, Printer } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY, getTodayStr, addDays } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';
import DateInput from '../../../components/DateInput';

export const SubscriptionModal = ({ client, packages = [], isRenew, onClose, onSave }) => {
  const { t, lang } = useLanguage();
  const defaultPkg = packages[0];
  const [form, setForm] = useState({
    package_id: defaultPkg ? defaultPkg.id.toString() : '',
    start_date: new Date().toISOString().split('T')[0],
    price: defaultPkg ? defaultPkg.default_price.toString() : '',
    paid_amount: defaultPkg ? defaultPkg.default_price.toString() : '',
    note: '',
    current_weight: '',
  });
  const [stackAfterCurrent, setStackAfterCurrent] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const cleanPrice = Number(parseFloat(form.price || 0).toFixed(2));
  const cleanPaid = Number(parseFloat(form.paid_amount || 0).toFixed(2));
  const planPrice = Math.max(0, cleanPrice);
  const paidAmount = Math.max(0, cleanPaid);
  const remainingAmount = Math.max(0, Number((planPrice - paidAmount).toFixed(2)));

  const todayStr = getTodayStr();
  const currentEndDate = client?.activeSubscription?.end_date || client?.latest_end_date || client?.end_date;
  const hasActivePlan = Boolean(isRenew && currentEndDate && currentEndDate >= todayStr);

  const pkg = packages.find((p) => p.id.toString() === form.package_id);
  const planDuration = pkg ? pkg.duration_days : 30;
  const computedStartDate = hasActivePlan && stackAfterCurrent ? addDays(currentEndDate, 1) : (form.start_date || todayStr);
  const computedEndDate = computedStartDate ? addDays(computedStartDate, planDuration - 1) : null;

  const handlePkgSelect = (id) => {
    const p = packages.find((item) => item.id.toString() === id);
    const newPrice = p ? p.default_price.toString() : form.price;
    setForm((prev) => ({ ...prev, package_id: id, price: newPrice, paid_amount: newPrice }));
  };

  const submit = async (withPrint = false) => {
    setError('');
    if (!form.package_id || !form.price) {
      setError(t('clients.modals.errSubRequired'));
      return;
    }
    const trimmedWeight = String(form.current_weight || '').trim();
    let parsedWeight = null;
    if (trimmedWeight !== '') {
      parsedWeight = parseFloat(trimmedWeight);
      if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
        setError(t('clients.modals.errWeightInvalid'));
        return;
      }
    }
    setSaving(true);
    const chosenStartDate = hasActivePlan && stackAfterCurrent ? computedStartDate : form.start_date;
    const payload = {
      client_id: client.id,
      package_id: parseInt(form.package_id, 10),
      start_date: chosenStartDate,
      stack_after_current: stackAfterCurrent,
      price: planPrice,
      paid_amount: paidAmount,
      note: form.note,
    };
    const res = await onSave({
      payload,
      isRenew,
      withPrint,
      pkg,
      planPrice,
      paidAmount,
      remainingAmount,
      computedEndDate,
      formStartDate: form.start_date,
      currentWeight: parsedWeight,
    });
    setSaving(false);
    if (res?.error) setError(res.error);
  };

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl w-full max-w-md flex flex-col">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
            {isRenew ? t('clients.modals.subRenewTitle') : t('clients.modals.subNewTitle')}
          </h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-[#202222] rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">{t('clients.form.package')}</label>
            <select
              value={form.package_id}
              onChange={(e) => handlePkgSelect(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors"
            >
              <option value="">{t('clients.modals.selectPackage')}</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {localizePackageName(p.title, lang)} ({p.duration_days}{t('common.units.dayShort')}) - {p.default_price} {t('common.currency')}
                </option>
              ))}
            </select>
          </div>

          {hasActivePlan && (
            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs leading-relaxed">
              <strong>{t('dashboard.renewModal.earlyRenewalPrefix')}</strong>{' '}
              {t('dashboard.renewModal.earlyRenewalBody', {
                currentEnd: formatDateDDMMYYYY(currentEndDate),
                start: formatDateDDMMYYYY(computedStartDate),
                end: formatDateDDMMYYYY(computedEndDate),
                days: planDuration,
              })}
            </div>
          )}

          {hasActivePlan && (
            <div className="space-y-2 p-3 bg-[#242626] border border-[#2a2c2c] rounded-xl text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="radio"
                  name="profile_renew_stack"
                  checked={stackAfterCurrent}
                  onChange={() => setStackAfterCurrent(true)}
                  className="text-[#CCFF00] focus:ring-[#CCFF00]"
                />
                <span className="font-semibold text-white">
                  {t('dashboard.renewModal.stackAfterCurrent')}{' '}
                  <span className="text-[#CCFF00] text-[10px] font-bold">{t('dashboard.renewModal.recommended')}</span>
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="radio"
                  name="profile_renew_stack"
                  checked={!stackAfterCurrent}
                  onChange={() => setStackAfterCurrent(false)}
                  className="text-[#CCFF00] focus:ring-[#CCFF00]"
                />
                <span>{t('dashboard.renewModal.startFromToday')}</span>
              </label>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">{t('clients.form.startDate')}</label>
              <DateInput
                value={hasActivePlan && stackAfterCurrent ? computedStartDate : form.start_date}
                onChange={(iso) => setForm((p) => ({ ...p, start_date: iso }))}
                disabled={hasActivePlan && stackAfterCurrent}
                className={`w-full px-3 py-2 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors font-mono text-sm ${
                  hasActivePlan && stackAfterCurrent ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">{t('clients.form.priceEgp')}</label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({ ...p, price: val, paid_amount: p.paid_amount === p.price ? val : p.paid_amount }));
                }}
                className="w-full px-3 py-2 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">{t('clients.form.paidEgp')}</label>
              <input
                type="number"
                value={form.paid_amount}
                onChange={(e) => setForm((p) => ({ ...p, paid_amount: e.target.value }))}
                className="w-full px-3 py-2 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
              />
            </div>
          </div>

          <div className="p-3 bg-[#242626] border border-[#2a2c2c] rounded-xl space-y-1 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>{t('clients.form.packagePrice')}</span>
              <span className="font-semibold text-white watar-numeric">{planPrice} {t('common.currency')}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>{t('clients.form.paidAmount')}</span>
              <span className="font-semibold text-white watar-numeric">{paidAmount} {t('common.currency')}</span>
            </div>
            <div className={`flex justify-between border-t border-[#2a2c2c] pt-1 ${remainingAmount > 0 ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
              <span>{t('clients.form.remainingDebt')}</span>
              <span className="watar-numeric">{remainingAmount} {t('common.currency')}</span>
            </div>
          </div>

          {computedEndDate && (
            <div className="flex items-center gap-2 text-sm text-[#CCFF00] bg-[#CCFF00]/10 border border-[#CCFF00]/20 px-3 py-2 rounded">
              <Calendar className="w-4 h-4" /> {t('clients.form.endsOn')}{' '}
              <strong dir="ltr">{formatDateDDMMYYYY(computedEndDate)}</strong>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
                {t('dashboard.renewModal.currentWeight')}
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={form.current_weight}
                onChange={(e) => setForm((p) => ({ ...p, current_weight: e.target.value }))}
                placeholder={client?.weight_kg > 0
                  ? t('dashboard.renewModal.weightPlaceholderCurrent', { weight: client.weight_kg })
                  : t('dashboard.renewModal.weightPlaceholderExample')}
                className="w-full px-3 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
                {t('clients.modals.noteOptional')}
              </label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                placeholder={t('clients.modals.notePlaceholder')}
                className="w-full px-3 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-sm"
              />
            </div>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-[#2a2c2c] bg-[#161717]/40 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 bg-[#202222] hover:bg-slate-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
          >
            {t('common.actions.cancel')}
          </button>
          <button
            onClick={() => submit(false)}
            disabled={saving}
            className="px-4 py-2.5 bg-[#202222] hover:bg-slate-600 border border-slate-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
          >
            {t('common.actions.save')}
          </button>
          <button
            onClick={() => submit(true)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] disabled:opacity-60 rounded-xl text-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            {saving ? t('common.actions.saving') : t('clients.modals.saveAndPrint')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionModal;

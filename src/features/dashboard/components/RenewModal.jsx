import React, { useState, useEffect } from 'react';
import { X, Printer } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import DateInput from '../../../components/DateInput';
import { formatDateDDMMYYYY, getTodayStr } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';
import { computeRenewalDates, computeSubscriptionPricing } from '../utils/dashboardMetrics';

export const RenewModal = ({ renewClient, onClose, packages = [], onSubmit }) => {
  const { t, lang } = useLanguage();
  const [stackAfterCurrent, setStackAfterCurrent] = useState(true);
  const [subFormData, setSubFormData] = useState({
    package_id: '', start_date: new Date().toISOString().split('T')[0],
    price: '', paid_amount: '', note: '', current_weight: '',
  });
  const [subError, setSubError] = useState('');

  useEffect(() => {
    if (renewClient) {
      setSubError('');
      setStackAfterCurrent(true);
      const defaultPkg = packages[0];
      setSubFormData({
        package_id: defaultPkg ? defaultPkg.id.toString() : '',
        start_date: new Date().toISOString().split('T')[0],
        price: defaultPkg ? defaultPkg.default_price.toString() : '',
        paid_amount: defaultPkg ? defaultPkg.default_price.toString() : '',
        note: 'Dashboard Renewal',
        current_weight: '',
      });
    }
  }, [renewClient, packages]);

  if (!renewClient) return null;

  const handlePackageSelect = (pkgId) => {
    const selected = packages.find((p) => p.id.toString() === pkgId);
    setSubFormData((prev) => selected
      ? { ...prev, package_id: pkgId, price: selected.default_price.toString(), paid_amount: selected.default_price.toString() }
      : { ...prev, package_id: pkgId });
  };

  const todayStr = getTodayStr();
  const currentEndDate = renewClient?.end_date || renewClient?.subscription_end || renewClient?.latest_end_date;
  const selectedPkg = packages.find((p) => p.id.toString() === subFormData.package_id?.toString());
  const planDuration = selectedPkg ? selectedPkg.duration_days : 30;
  const { hasActivePlan, computedStartDate, computedEndDate } = computeRenewalDates({
    currentEndDate, planDuration, stackAfterCurrent, startDate: subFormData.start_date, todayStr,
  });

  const paidVal = Number(subFormData.paid_amount !== '' && subFormData.paid_amount !== undefined ? subFormData.paid_amount : subFormData.price || 0);
  const priceVal = Number(subFormData.price || 0);
  const debtVal = Math.max(0, priceVal - paidVal);

  const handleSubmit = async (e, shouldPrint = false) => {
    if (e) e.preventDefault();
    setSubError('');
    if (!subFormData.package_id || !subFormData.price) return setSubError(t('dashboard.renewModal.errPlanPriceRequired'));

    const trimmedWeight = String(subFormData.current_weight || '').trim();
    let parsedWeight = null;
    if (trimmedWeight !== '') {
      parsedWeight = parseFloat(trimmedWeight);
      if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) return setSubError(t('dashboard.renewModal.errInvalidWeight'));
    }

    const pkgTitle = selectedPkg ? selectedPkg.title : 'Subscription';
    const { planPrice, paidAmount, remainingAmount } = computeSubscriptionPricing({
      price: subFormData.price, paidAmount: subFormData.paid_amount,
    });
    const chosenStartDate = hasActivePlan && stackAfterCurrent ? computedStartDate : subFormData.start_date;
    const payload = {
      client_id: renewClient.client_id,
      package_id: parseInt(subFormData.package_id, 10),
      start_date: chosenStartDate,
      stack_after_current: stackAfterCurrent,
      price: planPrice,
      paid_amount: paidAmount,
      note: subFormData.note,
    };
    const err = await onSubmit?.({
      payload, shouldPrint, clientInfo: renewClient, pkgTitle, planPrice, paidAmount, remainingAmount, currentWeight: parsedWeight,
    });
    if (err) setSubError(err);
  };

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-[70]">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-[#2a2c2c] bg-[#161717] flex justify-between items-center">
          <h3 className="text-lg font-black font-display tracking-wider uppercase text-white">
            {t('dashboard.renewModal.title')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          {subError && (
            <div className="bg-[#EF4444]/10 border border-[#EF4444] text-[#EF4444] p-3 rounded-xl text-xs font-bold uppercase tracking-wide">
              {subError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-slate-400 text-xs font-bold uppercase tracking-widest">{t('dashboard.renewModal.selectPackage')}</label>
            <select
              value={subFormData.package_id}
              onChange={(e) => handlePackageSelect(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white font-medium outline-none focus:border-[#CCFF00] transition-all"
            >
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {localizePackageName(pkg.title, lang)} ({pkg.duration_days} {t('common.units.days')}) - {pkg.default_price} {t('common.currency')}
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
                <input type="radio" name="renew_stack" checked={stackAfterCurrent} onChange={() => setStackAfterCurrent(true)} className="text-[#CCFF00] focus:ring-[#CCFF00]" />
                <span className="font-semibold text-white">
                  {t('dashboard.renewModal.stackAfterCurrent')}{' '}
                  <span className="text-[#CCFF00] text-[10px] font-bold">{t('dashboard.renewModal.recommended')}</span>
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input type="radio" name="renew_stack" checked={!stackAfterCurrent} onChange={() => setStackAfterCurrent(false)} className="text-[#CCFF00] focus:ring-[#CCFF00]" />
                <span>{t('dashboard.renewModal.startFromToday')}</span>
              </label>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-slate-400 text-xs font-bold uppercase tracking-widest">{t('dashboard.renewModal.startDate')}</label>
            <DateInput
              value={hasActivePlan && stackAfterCurrent ? computedStartDate : subFormData.start_date}
              onChange={(iso) => setSubFormData((prev) => ({ ...prev, start_date: iso }))}
              disabled={hasActivePlan && stackAfterCurrent}
              className={`w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white font-medium outline-none focus:border-[#CCFF00] transition-all font-mono ${hasActivePlan && stackAfterCurrent ? 'opacity-80 cursor-not-allowed' : ''}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-widest">{t('dashboard.renewModal.priceLabel')}</label>
              <input
                type="number"
                value={subFormData.price}
                onChange={(e) => setSubFormData((prev) => ({ ...prev, price: e.target.value }))}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white font-medium outline-none focus:border-[#CCFF00] transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-widest">{t('dashboard.renewModal.paidLabel')}</label>
              <input
                type="number"
                value={subFormData.paid_amount}
                onChange={(e) => setSubFormData((prev) => ({ ...prev, paid_amount: e.target.value }))}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white font-medium outline-none focus:border-[#CCFF00] transition-all"
              />
            </div>
          </div>

          <div className="p-3 bg-[#242626] border border-[#2a2c2c] rounded-xl space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>{t('dashboard.renewModal.packagePrice')}</span>
              <span className="font-mono text-white font-bold watar-numeric">{priceVal} {t('common.currency')}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>{t('dashboard.renewModal.paidAmount')}</span>
              <span className="font-mono text-emerald-400 font-bold watar-numeric">{paidVal} {t('common.currency')}</span>
            </div>
            <div className="flex justify-between text-slate-400 border-t border-[#2a2c2c] pt-1.5">
              <span>{t('dashboard.renewModal.remainingDebt')}</span>
              <span className={`font-mono watar-numeric ${debtVal > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}`}>
                {debtVal} {t('common.currency')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-widest">{t('dashboard.renewModal.currentWeight')}</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={subFormData.current_weight}
                onChange={(e) => setSubFormData((prev) => ({ ...prev, current_weight: e.target.value }))}
                placeholder={renewClient?.weight_kg > 0
                  ? t('dashboard.renewModal.weightPlaceholderCurrent', { weight: renewClient.weight_kg })
                  : t('dashboard.renewModal.weightPlaceholderExample')}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white font-medium outline-none focus:border-[#CCFF00] transition-all placeholder-slate-500 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-400 text-xs font-bold uppercase tracking-widest">{t('dashboard.renewModal.noteLabel')}</label>
              <input
                type="text"
                value={subFormData.note}
                onChange={(e) => setSubFormData((prev) => ({ ...prev, note: e.target.value }))}
                placeholder={t('dashboard.renewModal.notePlaceholder')}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white font-medium outline-none focus:border-[#CCFF00] transition-all placeholder-slate-600 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2.5 bg-[#202222] hover:bg-[#2a2c2c] border border-[#2a2c2c] text-white rounded font-bold uppercase tracking-wider text-xs transition-colors">
              {t('common.actions.cancel')}
            </button>
            <button type="submit" className="px-4 py-2.5 bg-[#8B5CF6] hover:bg-[#7c3aed] text-white rounded font-bold uppercase tracking-wider text-xs transition-all active:scale-95">
              {t('common.actions.save')}
            </button>
            <button type="button" onClick={(e) => handleSubmit(e, true)} className="px-4 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-black rounded font-bold uppercase tracking-wider text-xs transition-all active:scale-95 flex items-center">
              <Printer className="w-4 h-4 me-2" /> {t('dashboard.renewModal.saveAndPrint')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RenewModal;

import React from 'react';
import { Calendar } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';
import DateInput from '../../../components/DateInput';

export function InitialSubscriptionSection({
  addInitialMembership,
  setAddInitialMembership,
  subFormData,
  setSubFormData,
  packages = [],
  handlePackageSelect,
  endDatePreview,
}) {
  const { t, lang } = useLanguage();
  const priceVal = Number(subFormData.price || 0);
  const paidVal = Number(
    subFormData.paid_amount !== '' && subFormData.paid_amount !== undefined
      ? subFormData.paid_amount
      : subFormData.price || 0
  );
  const debtVal = Math.max(0, priceVal - paidVal);

  return (
    <div className="border-t border-[#2a2c2c] pt-6">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-xs font-black text-[#8B5CF6] uppercase tracking-widest">
          {t('clients.form.initialSubscription')}{' '}
          <span className="text-slate-600 font-bold ms-2">({t('common.actions.optional')})</span>
        </h4>
        <button
          type="button"
          onClick={() => setAddInitialMembership((p) => !p)}
          dir="ltr"
          className={`relative w-10 h-5 rounded-full transition-colors focus:outline-none ${addInitialMembership ? 'bg-[#8B5CF6]' : 'bg-[#2a2c2c]'}`}
        >
          <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${addInitialMembership ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
      </div>

      {addInitialMembership && (
        <div className="bg-[#161717] border border-[#2a2c2c] rounded p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{t('clients.form.package')}</label>
              <select
                value={subFormData.package_id}
                onChange={(e) => handlePackageSelect(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#8B5CF6] transition-colors"
              >
                <option value="">{t('clients.form.selectPlan')}</option>
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {localizePackageName(pkg.title, lang)} ({pkg.duration_days} {t('common.units.days')}) - {pkg.default_price} {t('common.currency')}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{t('clients.form.startDate')}</label>
              <DateInput
                value={subFormData.start_date}
                onChange={(iso) => setSubFormData((p) => ({ ...p, start_date: iso }))}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{t('clients.form.priceEgp')}</label>
              <input
                type="number"
                value={subFormData.price}
                onChange={(e) => setSubFormData((p) => ({ ...p, price: e.target.value }))}
                placeholder="0"
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#8B5CF6] transition-colors font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{t('clients.form.paidEgp')}</label>
              <input
                type="number"
                value={subFormData.paid_amount}
                onChange={(e) => setSubFormData((p) => ({ ...p, paid_amount: e.target.value }))}
                placeholder="0"
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#8B5CF6] transition-colors font-mono"
              />
            </div>
          </div>

          <div className="p-3 bg-[#242626] border border-[#2a2c2c] rounded-xl space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>{t('clients.form.packagePrice')}</span>
              <span className="font-mono text-white font-bold watar-numeric">{priceVal} {t('common.currency')}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>{t('clients.form.paidAmount')}</span>
              <span className="font-mono text-emerald-400 font-bold watar-numeric">{paidVal} {t('common.currency')}</span>
            </div>
            <div className="flex justify-between text-slate-400 border-t border-[#2a2c2c] pt-1.5">
              <span>{t('clients.form.remainingDebt')}</span>
              <span className={`font-mono watar-numeric ${debtVal > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}`}>
                {debtVal} {t('common.currency')}
              </span>
            </div>
          </div>

          {endDatePreview && (
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#CCFF00] bg-[#CCFF00]/10 border border-[#CCFF00]/20 px-3 py-2 rounded">
              <Calendar className="w-4 h-4 flex-shrink-0" />
              {t('clients.form.endsOn')} <span dir="ltr">{formatDateDDMMYYYY(endDatePreview)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default InitialSubscriptionSection;

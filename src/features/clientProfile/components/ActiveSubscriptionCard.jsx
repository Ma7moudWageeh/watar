import React from 'react';
import { Snowflake } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { localizePackageName } from '../../../utils/localizePackageName';
import { StatusBadge } from './StatusBadge';

export const ActiveSubscriptionCard = ({
  activeSub,
  onOpenFreezeModal,
  onUnfreeze,
}) => {
  const { t, lang } = useLanguage();
  if (!activeSub) return null;

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-[#868989] text-xs mb-1">{t('clients.profile.activeSubscription')}</p>
          <p className="text-white text-lg font-extrabold uppercase tracking-wider">
            {localizePackageName(activeSub.package_title, lang) || t('clients.profile.packageFallback')}
          </p>
          <p className="text-[#B4B8B8] text-sm mt-1 font-mono watar-numeric" dir="ltr">
            {formatDateDDMMYYYY(activeSub.start_date)} -&gt; {formatDateDDMMYYYY(activeSub.end_date)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-end">
            <p className="text-[#868989] text-xs">{t('clients.profile.paid')}</p>
            <p className="text-[#CCFF00] font-bold text-lg watar-numeric">
              {activeSub.price} {t('common.currency')}
            </p>
          </div>
          <StatusBadge status={activeSub.status} />
        </div>
      </div>

      {/* Freeze/Unfreeze */}
      <div className="flex flex-col gap-3 mt-4 border-t border-[#2A2C2C] pt-4">
        {activeSub.status === 'frozen' && activeSub.freeze_reason && (
          <div className="p-3 rounded-xl bg-[#38BDF8]/10 border border-[#38BDF8]/30">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#38BDF8] mb-1">
              {t('clients.profile.freezeReason')}
            </p>
            <p className="text-sm text-white">{activeSub.freeze_reason}</p>
          </div>
        )}
        <div className="flex gap-2">
          {activeSub.status === 'active' && (
            <button
              onClick={onOpenFreezeModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 border border-[#38BDF8]/30 text-[#38BDF8] rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors"
            >
              <Snowflake className="w-4 h-4" strokeWidth={2} /> {t('clients.profile.freezeMembership')}
            </button>
          )}
          {activeSub.status === 'frozen' && (
            <button
              onClick={onUnfreeze}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-[#38BDF8] hover:bg-[#0ea5e9] text-[#111111] transition-colors cursor-pointer"
            >
              <Snowflake className="w-4 h-4" strokeWidth={2} />
              <span>{t('clients.profile.unfreezeMembership')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActiveSubscriptionCard;

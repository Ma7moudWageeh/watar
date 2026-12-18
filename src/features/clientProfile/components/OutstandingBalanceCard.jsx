import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';

export const OutstandingBalanceCard = ({ remainingDebt, onSettleBalance }) => {
  const { t } = useLanguage();
  if (Number(remainingDebt) <= 0) return null;

  return (
    <div className="flex items-center justify-between p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-4">
      <div className="flex items-center gap-3">
        <div>
          <h4 className="font-bold text-sm">{t('clients.profile.outstandingTitle')}</h4>
          <p className="text-xs text-amber-400/80 watar-numeric">
            {t('clients.profile.totalDue')}{' '}
            <span className="font-bold text-base text-amber-300">
              {remainingDebt} {t('common.currency')}
            </span>
          </p>
        </div>
      </div>
      <button
        onClick={onSettleBalance}
        className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
      >
        {t('clients.profile.settleBalance')}
      </button>
    </div>
  );
};

export default OutstandingBalanceCard;

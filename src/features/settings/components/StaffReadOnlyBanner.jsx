import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function StaffReadOnlyBanner({ isOwner }) {
  const { t } = useLanguage();
  if (isOwner) return null;

  return (
    <div className="bg-amber-500/10 border border-amber-500/20 rounded p-4 text-amber-400 text-sm flex items-center">
      <ShieldAlert className="w-5 h-5 me-2 flex-shrink-0" />
      <span>
        {t('settings.readOnlyBanner.prefix')} <strong>{t('common.roles.reception')}</strong>
        {t('settings.readOnlyBanner.suffix')}
      </span>
    </div>
  );
}

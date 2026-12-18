import React from 'react';
import { Lock } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function AccessRestricted() {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
      <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
        <Lock className="w-8 h-8 text-brand-danger" />
      </div>
      <h2 className="text-2xl font-black font-display uppercase tracking-wider text-white">
        {t('reports.restricted.title')}
      </h2>
      <p className="text-slate-400 max-w-md">{t('reports.restricted.subtitle')}</p>
    </div>
  );
}

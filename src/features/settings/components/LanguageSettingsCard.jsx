import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function LanguageSettingsCard() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div className="bg-[#161717] border border-[#2A2C2C] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#202222] border border-[#2A2C2C] flex items-center justify-center shrink-0">
          <Globe className="w-5 h-5 text-[#CCFF00]" strokeWidth={2} />
        </div>
        <div>
          <h2 className="text-sm font-bold text-white">
            {t('settings.languageCard.title')}
          </h2>
          <p className="text-xs text-[#868989] mt-0.5">
            {t('settings.languageCard.subtitle')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0" role="group" aria-label={t('settings.languageCard.title')}>
        <button
          type="button"
          onClick={() => setLang('en')}
          data-testid="lang-btn-en"
          className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
            lang === 'en'
              ? 'bg-[#CCFF00] text-[#111111] border-[#CCFF00]'
              : 'bg-[#202222] text-[#B4B8B8] border-[#2A2C2C] hover:text-white'
          }`}
        >
          {t('settings.languageCard.englishLabel')}
        </button>
        <button
          type="button"
          onClick={() => setLang('ar')}
          data-testid="lang-btn-ar"
          className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
            lang === 'ar'
              ? 'bg-[#CCFF00] text-[#111111] border-[#CCFF00]'
              : 'bg-[#202222] text-[#B4B8B8] border-[#2A2C2C] hover:text-white'
          }`}
        >
          {t('settings.languageCard.arabicLabel')}
        </button>
      </div>
    </div>
  );
}

export default LanguageSettingsCard;

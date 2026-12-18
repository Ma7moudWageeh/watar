import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export function LanguageTogglePill({ className = '' }) {
  const { lang, setLang, t } = useLanguage();
  const nextLang = lang === 'ar' ? 'en' : 'ar';
  const label = lang === 'ar' ? t('common.language.switchToEnglish') : t('common.language.switchToArabic');

  return (
    <button
      type="button"
      onClick={() => setLang(nextLang)}
      data-testid="language-toggle-pill"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161717] hover:bg-[#202222] border border-[#2A2C2C] text-xs font-bold text-[#B4B8B8] hover:text-white transition-colors cursor-pointer ${className}`}
    >
      <Globe className="w-3.5 h-3.5 text-[#CCFF00]" strokeWidth={2} />
      <span>{label}</span>
    </button>
  );
}

export default LanguageTogglePill;

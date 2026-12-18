import React from 'react';
import { Plus } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function SettingsHeader({ activeTab, isOwner, onOpenAddPackage }) {
  const { t } = useLanguage();

  return (
    <div className="flex justify-between items-center gap-4">
      <div className="border-s-[3px] border-[#CCFF00] ps-4">
        <h1 className="text-3xl font-extrabold uppercase tracking-wider text-white">
          {t('settings.header.title')}
        </h1>
        <p className="text-[#868989] mt-1 text-sm">
          {t('settings.header.subtitle')}
        </p>
      </div>
      {activeTab === 'packages' && isOwner && (
        <button
          onClick={onOpenAddPackage}
          className="flex items-center px-4 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl transition-colors font-bold text-sm"
        >
          <Plus className="w-5 h-5 me-2" strokeWidth={2} /> {t('settings.header.addPackage')}
        </button>
      )}
    </div>
  );
}

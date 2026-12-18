import React from 'react';
import { Database, Download, Users, MessageSquare, Printer } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function SettingsTabBar({ activeTab, setActiveTab, isOwner }) {
  const { t } = useLanguage();

  const tabClass = (id) =>
    `px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center border-b-2 ${
      activeTab === id
        ? 'bg-[#202222] text-white border-[#CCFF00]'
        : 'text-[#868989] border-transparent hover:text-white'
    }`;

  return (
    <div className="flex bg-[#161717] p-1 rounded-xl border border-[#2A2C2C] w-fit flex-wrap gap-1">
      <button onClick={() => setActiveTab('packages')} className={tabClass('packages')}>
        <Database className="w-4 h-4 me-2" strokeWidth={2} /> {t('settings.tabs.packages')}
      </button>
      {isOwner && (
        <button onClick={() => setActiveTab('backup')} className={tabClass('backup')}>
          <Download className="w-4 h-4 me-2" strokeWidth={2} /> {t('settings.tabs.backup')}
        </button>
      )}
      {isOwner && (
        <button onClick={() => setActiveTab('staff')} className={tabClass('staff')}>
          <Users className="w-4 h-4 me-2" strokeWidth={2} /> {t('settings.tabs.staff')}
        </button>
      )}
      <button onClick={() => setActiveTab('whatsapp')} className={tabClass('whatsapp')}>
        <MessageSquare className="w-4 h-4 me-2" strokeWidth={2} /> {t('settings.tabs.whatsapp')}
      </button>
      {isOwner && (
        <button onClick={() => setActiveTab('receipt')} className={tabClass('receipt')}>
          <Printer className="w-4 h-4 me-2" strokeWidth={2} /> {t('settings.tabs.receipt')}
        </button>
      )}
    </div>
  );
}

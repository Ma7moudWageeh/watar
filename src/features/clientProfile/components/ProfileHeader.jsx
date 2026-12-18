import React from 'react';
import { ArrowLeft, ArrowRight, Edit2, Trash2, RefreshCw } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export const ProfileHeader = ({
  client,
  activeSub,
  isOwner,
  onBack,
  onEditClient,
  onDeleteClient,
  onOpenSubModal,
}) => {
  const { t, isRTL } = useLanguage();
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  return (
    <div className="flex items-center justify-between flex-wrap gap-4 mt-2 mb-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-[#868989] hover:text-[#CCFF00] transition-colors group"
      >
        <BackArrow
          className={`w-5 h-5 transition-transform ${isRTL ? 'group-hover:translate-x-0.5' : 'group-hover:-translate-x-0.5'}`}
          strokeWidth={2}
        />
        <span className="font-medium">{t('common.actions.back')}</span>
      </button>

      <h1 className="text-2xl font-extrabold uppercase tracking-wider text-white flex items-center gap-2 flex-1 min-w-0 truncate px-4">
        <span className="truncate">{client.name}</span>
      </h1>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={onEditClient}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#161717] hover:bg-[#202222] border border-[#2A2C2C] text-white rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors"
        >
          <Edit2 className="w-4 h-4" strokeWidth={2} /> {t('common.actions.edit')}
        </button>

        {isOwner && (
          <button
            onClick={onDeleteClient}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#F43F5E]/10 hover:bg-[#F43F5E]/20 border border-[#F43F5E]/30 text-[#F43F5E] rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors"
          >
            <Trash2 className="w-4 h-4" strokeWidth={2} /> {t('clients.profile.deleteAthlete')}
          </button>
        )}

        <button
          onClick={onOpenSubModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl text-sm font-bold uppercase tracking-wider transition-colors"
        >
          <RefreshCw className="w-4 h-4" strokeWidth={2} />
          {activeSub ? t('clients.profile.renewSub') : t('clients.profile.addSub')}
        </button>
      </div>
    </div>
  );
};

export default ProfileHeader;

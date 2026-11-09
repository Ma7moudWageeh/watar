import React from 'react';
import { ArrowLeft, Edit2, Trash2, RefreshCw } from 'lucide-react';

export const ProfileHeader = ({
  client,
  activeSub,
  isOwner,
  onBack,
  onEditClient,
  onDeleteClient,
  onOpenSubModal,
}) => {
  return (
    <div className="flex items-center justify-between flex-wrap gap-4 mt-2 mb-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-400 hover:text-[#CCFF00] transition-colors group"
      >
        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
        <span className="font-medium">Back</span>
      </button>

      <h1 className="text-2xl font-black font-display uppercase tracking-wider text-white flex items-center gap-2 flex-1 min-w-0 truncate px-4">
        <span className="truncate">{client.name}</span>
      </h1>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={onEditClient}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#161717] hover:bg-[#202222] border border-[#2a2c2c] text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
        >
          <Edit2 className="w-4 h-4" /> Edit
        </button>

        {isOwner && (
          <button
            onClick={onDeleteClient}
            className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Delete Client
          </button>
        )}

        <button
          onClick={onOpenSubModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] text-black rounded-xl text-sm font-semibold shadow-lg shadow-[#CCFF00]/20 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          {activeSub ? 'Renew Subscription' : 'Add Subscription'}
        </button>
      </div>
    </div>
  );
};

export default ProfileHeader;

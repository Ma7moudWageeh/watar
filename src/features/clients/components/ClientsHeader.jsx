import React from 'react';
import { Plus } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function ClientsHeader({ totalCount = 0, onAddClient = () => {} }) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div className="border-s-[3px] border-[#CCFF00] ps-4">
        <h1 className="text-3xl font-extrabold text-white uppercase tracking-wider">
          {t('clients.header.title')}
        </h1>
        <p className="text-[#868989] mt-1 uppercase tracking-widest text-xs font-bold watar-numeric">
          {t('clients.header.totalRegistered', { count: totalCount })}
        </p>
      </div>
      <button
        onClick={onAddClient}
        className="flex items-center px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl transition-colors font-bold uppercase tracking-wider text-sm"
      >
        <Plus className="w-5 h-5 me-1.5" strokeWidth={2} /> {t('clients.header.addNewClient')}
      </button>
    </div>
  );
}

export default ClientsHeader;

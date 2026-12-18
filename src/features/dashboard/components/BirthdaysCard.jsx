import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Cake } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export const BirthdaysCard = ({ count = 0 }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  if (count <= 0) return null;

  return (
    <div
      onClick={() => navigate('/clients', { state: { initialTab: 'BIRTHDAYS' } })}
      className="card-elevated p-6 border-t-2 border-t-[#FACC15] flex items-center justify-between cursor-pointer hover:border-[#FACC15] transition-colors"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#868989]">
          {t('dashboard.cards.todaysBirthdays')}
        </p>
        <h3 className="text-4xl font-extrabold text-[#FACC15] mt-2 watar-numeric">{count}</h3>
        <p className="text-xs text-[#FACC15]/80 mt-1 font-bold tracking-widest uppercase">
          {t('dashboard.cards.celebrationsToday')}
        </p>
      </div>
      <div className="p-3 bg-[#FACC15]/10 rounded-xl border border-[#FACC15]/30">
        <Cake className="w-6 h-6 text-[#FACC15]" strokeWidth={2} />
      </div>
    </div>
  );
};

export default BirthdaysCard;

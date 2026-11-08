import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Cake } from 'lucide-react';

export const BirthdaysCard = ({ count = 0 }) => {
  const navigate = useNavigate();
  if (count <= 0) return null;

  return (
    <div
      onClick={() => navigate('/clients', { state: { initialTab: 'BIRTHDAYS' } })}
      className="card p-6 bg-[#161717] border-t-4 border-yellow-400 flex items-center justify-between cursor-pointer hover:border-yellow-300 hover:scale-[1.01] transition-all shadow-sm"
    >
      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Today's Birthdays</p>
        <h3 className="text-4xl font-black font-display text-yellow-400 mt-2">{count}</h3>
        <p className="text-xs text-yellow-400/80 mt-1 font-bold tracking-widest uppercase">Celebrations Today 🎂</p>
      </div>
      <div className="p-3 bg-yellow-400/10 rounded-xl border border-yellow-400/20">
        <Cake className="w-6 h-6 text-yellow-400" />
      </div>
    </div>
  );
};

export default BirthdaysCard;

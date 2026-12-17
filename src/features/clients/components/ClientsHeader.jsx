import React from 'react';
import { Plus } from 'lucide-react';

/**
 * ClientsHeader: page title, athlete count subtitle, and "+ Add Client" action button.
 */
export function ClientsHeader({ totalCount = 0, onAddClient = () => {} }) {
  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div className="border-l-[3px] border-[#CCFF00] pl-4">
        <h1 className="text-3xl font-extrabold text-white uppercase tracking-wider">Clients</h1>
        <p className="text-[#868989] mt-1 uppercase tracking-widest text-xs font-bold watar-numeric">
          Total registered athletes: {totalCount}
        </p>
      </div>
      <button
        onClick={onAddClient}
        className="flex items-center px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl transition-colors font-bold uppercase tracking-wider text-sm"
      >
        <Plus className="w-5 h-5 mr-1.5" strokeWidth={2} /> Add Client
      </button>
    </div>
  );
}

export default ClientsHeader;

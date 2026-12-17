import React from 'react';
import { Plus } from 'lucide-react';

export function SettingsHeader({ activeTab, isOwner, onOpenAddPackage }) {
  return (
    <div className="flex justify-between items-center gap-4">
      <div className="border-l-[3px] border-[#CCFF00] pl-4">
        <h1 className="text-3xl font-extrabold uppercase tracking-wider text-white">Settings</h1>
        <p className="text-[#868989] mt-1 text-sm">
          Manage system configurations, membership packages, receipts, and database backups.
        </p>
      </div>
      {activeTab === 'packages' && isOwner && (
        <button
          onClick={onOpenAddPackage}
          className="flex items-center px-4 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl transition-colors font-bold text-sm"
        >
          <Plus className="w-5 h-5 mr-2" strokeWidth={2} /> Add Package
        </button>
      )}
    </div>
  );
}

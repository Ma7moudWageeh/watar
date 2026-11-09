import React from 'react';
import { Plus } from 'lucide-react';

export function SettingsHeader({ activeTab, isOwner, onOpenAddPackage }) {
  return (
    <div className="flex justify-between items-center">
      <div>
        <h1 className="text-3xl font-black font-display uppercase tracking-wider text-white">Settings</h1>
        <p className="text-slate-400 mt-1">Manage system configurations, membership packages, and database backups.</p>
      </div>
      {activeTab === 'packages' && isOwner && (
        <button
          onClick={onOpenAddPackage}
          className="flex items-center px-4 py-2.5 bg-brand-accent hover:bg-[#b8e600] text-black rounded-xl transition-colors font-medium shadow"
        >
          <Plus className="w-5 h-5 mr-2" /> Add Package
        </button>
      )}
    </div>
  );
}

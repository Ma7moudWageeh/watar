import React from 'react';
import { Database, Download, Users, MessageSquare, Printer } from 'lucide-react';

export function SettingsTabBar({ activeTab, setActiveTab, isOwner }) {
  return (
    <div className="flex space-x-2 bg-brand-panel p-1 rounded border border-[#2a2c2c] w-fit flex-wrap gap-1">
      <button
        onClick={() => setActiveTab('packages')}
        className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center ${
          activeTab === 'packages'
            ? 'bg-[#202222] text-white shadow'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <Database className="w-4 h-4 mr-2" /> Package Management
      </button>
      {isOwner && (
        <button
          onClick={() => setActiveTab('backup')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center ${
            activeTab === 'backup'
              ? 'bg-[#202222] text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Download className="w-4 h-4 mr-2" /> Backup & Data Export
        </button>
      )}
      {isOwner && (
        <button
          onClick={() => setActiveTab('staff')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center ${
            activeTab === 'staff'
              ? 'bg-[#202222] text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4 mr-2" /> Staff & Accounts
        </button>
      )}
      <button
        onClick={() => setActiveTab('whatsapp')}
        className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center ${
          activeTab === 'whatsapp'
            ? 'bg-[#202222] text-white shadow'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <MessageSquare className="w-4 h-4 mr-2" /> WhatsApp Templates
      </button>
      {isOwner && (
        <button
          onClick={() => setActiveTab('receipt')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center ${
            activeTab === 'receipt'
              ? 'bg-[#202222] text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Printer className="w-4 h-4 mr-2" /> Receipt Branding
        </button>
      )}
    </div>
  );
}

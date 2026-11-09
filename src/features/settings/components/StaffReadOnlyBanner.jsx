import React from 'react';
import { ShieldAlert } from 'lucide-react';

export function StaffReadOnlyBanner({ isOwner }) {
  if (isOwner) return null;

  return (
    <div className="bg-amber-500/10 border border-amber-500/20 rounded p-4 text-amber-400 text-sm flex items-center">
      <ShieldAlert className="w-5 h-5 mr-2 flex-shrink-0" />
      <span>
        You are logged in as <strong>Reception</strong>. Settings modifications, backups, and CSV exports are strictly restricted to Owners.
      </span>
    </div>
  );
}

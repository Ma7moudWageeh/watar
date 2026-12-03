import React from 'react';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { StaffTable } from './StaffTable';
import { OwnerPasswordCard } from '../components/OwnerPasswordCard';

export function StaffTab({ staffHook, ownerSecurityHook, isOwner }) {
  const {
    staffList,
    staffLoading,
    staffMsg,
    setIsStaffModalOpen,
    setStaffForm,
    setStaffFormError,
    handleDeleteStaff,
  } = staffHook;

  if (!isOwner) return null;

  return (
    <div className="space-y-6">
      {staffMsg.text && (
        <div
          className={`p-4 rounded border text-sm flex items-center ${
            staffMsg.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-green-500/10 border-green-500/30 text-green-400'
          }`}
        >
          {staffMsg.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 mr-2 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 mr-2 flex-shrink-0" />
          )}
          <span>{staffMsg.text}</span>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#2a2c2c] bg-brand-panel flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold text-white">Staff Accounts</h2>
            <p className="text-slate-400 text-sm mt-0.5">Manage system login accounts for staff members.</p>
          </div>
          <button
            onClick={() => {
              setStaffFormError('');
              setStaffForm({ fullName: '', username: '', password: '' });
              setIsStaffModalOpen(true);
            }}
            className="flex items-center px-4 py-2.5 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] text-black rounded-xl text-sm font-semibold transition-colors shadow-lg shadow-[#CCFF00]/20"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Staff Account
          </button>
        </div>

        {staffLoading ? (
          <div className="p-8 text-center text-slate-400">Loading accounts…</div>
        ) : (
          <StaffTable staffList={staffList} onDeleteStaff={handleDeleteStaff} />
        )}
      </div>

      <OwnerPasswordCard ownerSecurityHook={ownerSecurityHook} isOwner={isOwner} />
    </div>
  );
}

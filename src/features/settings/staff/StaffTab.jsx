import React from 'react';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { StaffTable } from './StaffTable';
import { OwnerPasswordCard } from '../components/OwnerPasswordCard';

export function StaffTab({ staffHook, ownerSecurityHook, isOwner }) {
  const { t } = useLanguage();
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
            <AlertTriangle className="w-5 h-5 me-2 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 me-2 flex-shrink-0" />
          )}
          <span>{staffMsg.text}</span>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#2a2c2c] bg-brand-panel flex justify-between items-center gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">{t('settings.staff.title')}</h2>
            <p className="text-slate-400 text-sm mt-0.5">{t('settings.staff.subtitle')}</p>
          </div>
          <button
            onClick={() => {
              setStaffFormError('');
              setStaffForm({ fullName: '', username: '', password: '' });
              setIsStaffModalOpen(true);
            }}
            className="flex items-center px-4 py-2.5 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] rounded-xl text-sm transition-colors"
          >
            <Plus className="w-4 h-4 me-2" /> {t('settings.staff.addBtn')}
          </button>
        </div>

        {staffLoading ? (
          <div className="p-8 text-center text-slate-400">{t('settings.staff.loading')}</div>
        ) : (
          <StaffTable staffList={staffList} onDeleteStaff={handleDeleteStaff} />
        )}
      </div>

      <OwnerPasswordCard ownerSecurityHook={ownerSecurityHook} isOwner={isOwner} />
    </div>
  );
}

import React from 'react';
import { Users, X, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function AddStaffModal({
  isOpen,
  isOwner,
  staffForm,
  staffFormError,
  showStaffPassword,
  setShowStaffPassword,
  setStaffForm,
  onClose,
  onSubmit,
}) {
  const { t } = useLanguage();
  if (!isOpen || !isOwner) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-brand-surface border border-[#2a2c2c] rounded-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#CCFF00]" /> {t('settings.staff.modalTitle')}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 hover:bg-[#202222] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          {staffFormError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm">
              {staffFormError}
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
              {t('settings.staff.fullNameLabel')}
            </label>
            <input
              type="text"
              value={staffForm.fullName}
              onChange={(e) => setStaffForm((p) => ({ ...p, fullName: e.target.value }))}
              placeholder={t('settings.staff.fullNamePlaceholder')}
              className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
              {t('settings.staff.usernameLabel')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={staffForm.username}
              onChange={(e) => setStaffForm((p) => ({ ...p, username: e.target.value }))}
              placeholder={t('settings.staff.usernamePlaceholder')}
              className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-start"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">
              {t('settings.staff.passwordLabel')}
            </label>
            <div className="relative">
              <input
                type={showStaffPassword ? 'text' : 'password'}
                dir="ltr"
                value={staffForm.password}
                onChange={(e) => setStaffForm((p) => ({ ...p, password: e.target.value }))}
                placeholder={t('settings.staff.passwordPlaceholder')}
                className="w-full px-4 py-2.5 pe-12 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-[#CCFF00] transition-colors text-start"
              />
              <button
                type="button"
                onClick={() => setShowStaffPassword((p) => !p)}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
              >
                {showStaffPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-[#2a2c2c]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-[#202222] hover:bg-slate-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] rounded-xl text-sm transition-colors"
            >
              {t('settings.staff.createAccountBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import React from 'react';
import { KeyRound } from 'lucide-react';

export default function ForgotPasswordModal({
  showReset,
  resetStep,
  setResetStep,
  resetData,
  resetError,
  setResetError,
  resetLoading,
  handleResetChange,
  closeReset,
  handleVerifyPin,
  handleResetSubmit,
}) {
  if (!showReset) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/90 flex items-center justify-center p-4 z-50">
      <div className="bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl shadow-2xl p-6 w-full max-w-md">
        <h2 className="text-lg font-black font-display text-white uppercase tracking-wider mb-1">
          {resetStep === 1 ? 'Verify Security PIN' : 'Set New Password'}
        </h2>
        <p className="text-slate-400 text-xs mb-5">
          {resetStep === 1
            ? 'Enter your username and Security PIN to continue.'
            : 'Choose a new password. You will be signed in automatically.'}
        </p>

        {resetError && (
          <div className="bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#EF4444] p-3 rounded-xl text-xs font-bold uppercase tracking-wider mb-4">
            {resetError}
          </div>
        )}

        {resetStep === 1 ? (
          <form onSubmit={handleVerifyPin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Username</label>
              <input
                type="text"
                name="username"
                value={resetData.username}
                onChange={handleResetChange}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Security PIN</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <KeyRound className="h-4 w-4 text-slate-500" />
                </div>
                <input
                  type="password"
                  name="masterPin"
                  value={resetData.masterPin}
                  onChange={handleResetChange}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] tracking-widest transition-colors"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={closeReset}
                className="px-4 py-2.5 bg-[#202222] hover:bg-[#2a2c2c] border border-[#2a2c2c] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7c3aed] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all active:scale-95"
              >
                {resetLoading ? 'Verifying...' : 'Continue'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">New Password</label>
              <input
                type="password"
                name="newPassword"
                value={resetData.newPassword}
                onChange={handleResetChange}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={resetData.confirmPassword}
                onChange={handleResetChange}
                className="w-full px-4 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] transition-colors"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setResetStep(1);
                  setResetError('');
                }}
                className="px-4 py-2.5 bg-[#202222] hover:bg-[#2a2c2c] border border-[#2a2c2c] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7c3aed] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all active:scale-95"
              >
                {resetLoading ? 'Updating...' : 'Reset & Sign In'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

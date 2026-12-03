import React, { useState } from 'react';
import { Send, RefreshCw, Eye, EyeOff, ShieldCheck } from 'lucide-react';

export default function ForgotPasswordModal({
  showReset,
  resetStep,
  setResetStep,
  resetData,
  resetCooldown,
  resetMaskedChatId,
  resetError,
  setResetError,
  resetLoading,
  handleResetChange,
  closeReset,
  handleSendRecoveryOtp,
  handleResetSubmit,
}) {
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  if (!showReset) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/90 flex items-center justify-center p-4 z-50">
      <div className="bg-[#161717] border border-[#2a2c2c] rounded-2xl shadow-2xl p-6 w-full max-w-md space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 flex items-center justify-center text-[#CCFF00]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black font-display text-white uppercase tracking-wider">
              Forgot Owner Password?
            </h2>
            <p className="text-slate-400 text-xs">
              {resetStep === 1
                ? 'Send a 6-digit recovery code to your linked Telegram Backup account.'
                : `Enter the 6-digit code${resetMaskedChatId ? ` (${resetMaskedChatId})` : ''} and choose a new password.`}
            </p>
          </div>
        </div>

        {resetError && (
          <div className="bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#EF4444] p-3 rounded-xl text-xs font-semibold">
            {resetError}
          </div>
        )}

        {resetStep === 1 ? (
          <form onSubmit={handleSendRecoveryOtp} className="space-y-4">
            <div className="bg-[#111111] border border-[#2a2c2c] rounded-xl p-4 text-xs text-slate-300 leading-relaxed">
              Recovery requires your Owner Telegram Backup link and an active internet connection. Staff members should contact the Owner to reset their account.
            </div>

            <div className="flex justify-end space-x-3 pt-1">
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
                className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-black rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {resetLoading ? 'Sending...' : 'Send Recovery Code'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                  6-Digit Verification Code
                </label>
                <button
                  type="button"
                  disabled={resetLoading || resetCooldown > 0}
                  onClick={handleSendRecoveryOtp}
                  className="text-[11px] font-semibold text-[#CCFF00] hover:underline flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw className="w-3 h-3" />
                  {resetCooldown > 0 ? `Resend (${resetCooldown}s)` : 'Resend Code'}
                </button>
              </div>
              <input
                type="text"
                name="otpCode"
                inputMode="numeric"
                maxLength={6}
                value={resetData.otpCode}
                onChange={(e) => handleResetChange({ target: { name: 'otpCode', value: e.target.value.replace(/\D/g, '').slice(0, 6) } })}
                placeholder="123456"
                className="w-full px-4 py-2.5 bg-[#111111] border border-[#2a2c2c] rounded-xl text-white text-center font-mono tracking-[0.4em] text-base outline-none focus:border-[#CCFF00]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">New Password</label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  name="newPassword"
                  value={resetData.newPassword}
                  onChange={handleResetChange}
                  placeholder="Minimum 6 characters"
                  className="w-full px-4 py-2.5 pr-10 bg-[#111111] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00]"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-200"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  name="confirmPassword"
                  value={resetData.confirmPassword}
                  onChange={handleResetChange}
                  placeholder="Repeat new password"
                  className="w-full px-4 py-2.5 pr-10 bg-[#111111] border border-[#2a2c2c] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-200"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setResetStep(1);
                  setResetError('');
                }}
                className="px-4 py-2.5 bg-[#202222] hover:bg-[#2a2c2c] border border-[#2a2c2c] text-white rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-black rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-50"
              >
                {resetLoading ? 'Resetting...' : 'Reset Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

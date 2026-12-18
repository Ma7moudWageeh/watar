import React, { useState } from 'react';
import { Send, RefreshCw, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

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
  const { t } = useLanguage();
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  if (!showReset) return null;

  const maskedPart = resetMaskedChatId ? ` (${resetMaskedChatId})` : '';

  return (
    <div className="fixed inset-0 bg-[#111111]/90 flex items-center justify-center p-4 z-50">
      <div className="bg-[#161717] border border-[#2A2C2C] rounded-xl p-6 w-full max-w-md space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#202222] border border-[#2A2C2C] flex items-center justify-center text-[#CCFF00]">
            <ShieldCheck className="w-5 h-5" strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white uppercase tracking-wider">
              {t('auth.forgot.title')}
            </h2>
            <p className="text-[#868989] text-xs">
              {resetStep === 1
                ? t('auth.forgot.step1Subtitle')
                : t('auth.forgot.step2Subtitle', { masked: maskedPart })}
            </p>
          </div>
        </div>

        {resetError && (
          <div className="bg-[#F43F5E]/10 border border-[#F43F5E]/40 text-[#F43F5E] p-3 rounded-xl text-xs font-semibold">
            {resetError}
          </div>
        )}

        {resetStep === 1 ? (
          <form onSubmit={handleSendRecoveryOtp} className="space-y-4">
            <div className="bg-[#202222] border border-[#2A2C2C] rounded-xl p-4 text-xs text-[#B4B8B8] leading-relaxed">
              {t('auth.forgot.step1Info')}
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={closeReset}
                className="px-4 py-2.5 bg-[#202222] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
              >
                {t('common.actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={2} />
                {resetLoading ? t('auth.forgot.sendingOtp') : t('auth.forgot.sendOtp')}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">
                  {t('auth.forgot.codeLabel')}
                </label>
                <button
                  type="button"
                  disabled={resetLoading || resetCooldown > 0}
                  onClick={handleSendRecoveryOtp}
                  className="text-[11px] font-semibold text-[#CCFF00] hover:underline flex items-center gap-1 disabled:opacity-50 watar-numeric"
                >
                  <RefreshCw className="w-3 h-3" strokeWidth={2} />
                  {resetCooldown > 0
                    ? t('auth.forgot.resendWait', { seconds: resetCooldown })
                    : t('auth.forgot.resendCode')}
                </button>
              </div>
              <input
                type="text"
                dir="ltr"
                name="otpCode"
                inputMode="numeric"
                maxLength={6}
                value={resetData.otpCode}
                onChange={(e) => handleResetChange({ target: { name: 'otpCode', value: e.target.value.replace(/\D/g, '').slice(0, 6) } })}
                placeholder="123456"
                className="w-full px-4 py-2.5 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-center font-mono tracking-[0.4em] text-base outline-none focus:border-[#CCFF00] watar-numeric"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">
                {t('auth.forgot.newPasswordLabel')}
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  dir="ltr"
                  name="newPassword"
                  value={resetData.newPassword}
                  onChange={handleResetChange}
                  placeholder={t('auth.forgot.newPasswordPlaceholder')}
                  className="w-full px-4 py-2.5 pe-10 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] text-start"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute inset-y-0 end-0 pe-3 flex items-center text-[#868989] hover:text-white"
                >
                  {showNew ? <EyeOff className="w-4 h-4" strokeWidth={2} /> : <Eye className="w-4 h-4" strokeWidth={2} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">
                {t('auth.forgot.confirmPasswordLabel')}
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  dir="ltr"
                  name="confirmPassword"
                  value={resetData.confirmPassword}
                  onChange={handleResetChange}
                  placeholder={t('auth.forgot.confirmPasswordPlaceholder')}
                  className="w-full px-4 py-2.5 pe-10 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm outline-none focus:border-[#CCFF00] text-start"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute inset-y-0 end-0 pe-3 flex items-center text-[#868989] hover:text-white"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" strokeWidth={2} /> : <Eye className="w-4 h-4" strokeWidth={2} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setResetStep(1);
                  setResetError('');
                }}
                className="px-4 py-2.5 bg-[#202222] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-white rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                {t('common.actions.back')}
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-xl text-xs font-bold uppercase tracking-wider disabled:opacity-50"
              >
                {resetLoading ? t('auth.forgot.resettingBtn') : t('auth.forgot.resetBtn')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

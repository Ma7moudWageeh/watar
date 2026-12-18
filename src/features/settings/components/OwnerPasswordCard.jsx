import React, { useState } from 'react';
import { ShieldCheck, Lock, Eye, EyeOff, Send, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

function PasswordInput({ label, value, onChange, placeholder, disabled, toggleAria }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </label>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          dir="ltr"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full bg-[#111111] border border-[#2a2c2c] focus:border-[#CCFF00] rounded-xl px-3.5 py-2.5 pe-10 text-sm text-white outline-none transition-colors disabled:opacity-50 text-start"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={toggleAria}
          className="absolute inset-y-0 end-0 pe-3 flex items-center text-slate-500 hover:text-slate-200"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export function OwnerPasswordCard({ ownerSecurityHook, isOwner }) {
  const { t } = useLanguage();
  if (!isOwner || !ownerSecurityHook) return null;

  const {
    telegramLinked,
    maskedChatId,
    checkingTelegram,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    otpStep,
    otpCode,
    setOtpCode,
    cooldownSeconds,
    loading,
    msg,
    handleRequestOtp,
    handleConfirmChangePassword,
    cancelOtpStep,
  } = ownerSecurityHook;

  return (
    <div className="card bg-brand-panel border border-[#2a2c2c] rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-[#2a2c2c] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 flex items-center justify-center text-[#CCFF00]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">{t('settings.ownerSecurity.title')}</h3>
            <p className="text-xs text-slate-400">{t('settings.ownerSecurity.subtitle')}</p>
          </div>
        </div>
        {telegramLinked && (
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            {t('settings.ownerSecurity.badge2fa')}
          </span>
        )}
      </div>

      <div className="p-6 space-y-5">
        {!checkingTelegram && !telegramLinked ? (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-200">{t('settings.ownerSecurity.unlinkedTitle')}</p>
              <p className="text-xs text-amber-300/80 leading-relaxed">{t('settings.ownerSecurity.unlinkedDesc')}</p>
            </div>
          </div>
        ) : (
          <>
            {msg.text && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
                  msg.type === 'error'
                    ? 'bg-red-500/10 border-red-500/30 text-red-300'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                }`}
              >
                {msg.type === 'error' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                )}
                <span>{msg.text}</span>
              </div>
            )}

            {!otpStep ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <PasswordInput
                    label={t('settings.ownerSecurity.currentPassword')}
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    placeholder={t('settings.ownerSecurity.currentPlaceholder')}
                    disabled={loading}
                    toggleAria={t('settings.ownerSecurity.toggleVisibilityAria', { label: t('settings.ownerSecurity.currentPassword') })}
                  />
                  <PasswordInput
                    label={t('settings.ownerSecurity.newPassword')}
                    value={newPassword}
                    onChange={setNewPassword}
                    placeholder={t('settings.ownerSecurity.newPlaceholder')}
                    disabled={loading}
                    toggleAria={t('settings.ownerSecurity.toggleVisibilityAria', { label: t('settings.ownerSecurity.newPassword') })}
                  />
                  <PasswordInput
                    label={t('settings.ownerSecurity.confirmPassword')}
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder={t('settings.ownerSecurity.confirmPlaceholder')}
                    disabled={loading}
                    toggleAria={t('settings.ownerSecurity.toggleVisibilityAria', { label: t('settings.ownerSecurity.confirmPassword') })}
                  />
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] text-black font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    {loading ? t('settings.ownerSecurity.sendingCode') : t('settings.ownerSecurity.sendCodeBtn')}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmChangePassword} className="space-y-4 bg-[#111111] border border-[#2a2c2c] rounded-xl p-5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Lock className="w-4 h-4 text-[#CCFF00]" />
                    <span>{t('settings.ownerSecurity.enterOtpTitle')}</span>
                  </div>
                  {maskedChatId && (
                    <span className="text-xs text-slate-400 watar-numeric">
                      {t('settings.ownerSecurity.sentToTelegram', { id: maskedChatId })}
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={t('settings.ownerSecurity.otpPlaceholder')}
                    className="flex-1 bg-[#161717] border border-[#2a2c2c] focus:border-[#CCFF00] rounded-xl px-4 py-2.5 text-center tracking-[0.4em] font-mono text-base text-white outline-none watar-numeric"
                  />

                  <button
                    type="button"
                    disabled={loading || cooldownSeconds > 0}
                    onClick={handleRequestOtp}
                    className="px-4 py-2.5 rounded-xl bg-[#202222] hover:bg-[#2a2d2d] border border-[#343737] text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 disabled:opacity-50 watar-numeric"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {cooldownSeconds > 0
                      ? t('settings.ownerSecurity.resendWait', { seconds: cooldownSeconds })
                      : t('settings.ownerSecurity.resendBtn')}
                  </button>
                </div>

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={cancelOtpStep}
                    className="px-4 py-2.5 rounded-xl bg-[#202222] hover:bg-[#2a2d2d] text-slate-300 text-xs font-semibold"
                  >
                    {t('common.actions.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black font-bold text-xs uppercase tracking-wider disabled:opacity-50"
                  >
                    {loading ? t('settings.ownerSecurity.updatingBtn') : t('settings.ownerSecurity.confirmUpdateBtn')}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

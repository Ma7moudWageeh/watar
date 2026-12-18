import React from 'react';
import { Unlink, RefreshCw, AlertTriangle, X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function TelegramDisconnectModal({
  isOpen,
  otpCode,
  setOtpCode,
  cooldownSeconds,
  maskedChatId,
  busy,
  error,
  onResendOtp,
  onConfirm,
  onClose,
}) {
  const { t } = useLanguage();
  if (!isOpen) return null;

  const maskedPart = maskedChatId ? ` (${maskedChatId})` : '';

  return (
    <div className="fixed inset-0 bg-[#111111]/85 flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-md bg-[#161717] border border-[#2a2c2c] rounded-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
              <Unlink className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{t('settings.telegramDisconnect.title')}</h3>
              <p className="text-xs text-slate-400">
                {t('settings.telegramDisconnect.subtitle', { masked: maskedPart })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('settings.telegramDisconnect.closeAria')}
            className="text-slate-400 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onConfirm} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              {t('settings.telegramDisconnect.codeLabel')}
            </label>
            <input
              type="text"
              dir="ltr"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder={t('settings.telegramDisconnect.codePlaceholder')}
              className="w-full bg-[#111111] border border-[#2a2c2c] focus:border-[#CCFF00] rounded-xl px-4 py-2.5 text-center tracking-[0.4em] font-mono text-base text-white outline-none watar-numeric"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={busy || cooldownSeconds > 0}
              onClick={onResendOtp}
              className="px-3.5 py-2 rounded-xl bg-[#202222] hover:bg-[#2a2d2d] border border-[#343737] text-xs font-semibold text-slate-200 flex items-center gap-1.5 disabled:opacity-50 watar-numeric"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {cooldownSeconds > 0
                ? t('settings.telegramDisconnect.resendWait', { seconds: cooldownSeconds })
                : t('settings.telegramDisconnect.resendBtn')}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#202222] hover:bg-[#2a2d2d] text-xs font-semibold text-slate-300"
              >
                {t('common.actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50"
              >
                {busy ? t('settings.telegramDisconnect.disconnecting') : t('settings.telegramDisconnect.confirmBtn')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

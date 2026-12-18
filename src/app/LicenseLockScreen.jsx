import React from 'react';
import {
  ShieldAlert,
  Download,
  RefreshCw,
  ArrowRightLeft,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import watarLogoPrimary from '../assets/branding/watar-logo-primary.png';
import { useLanguage } from '../context/LanguageContext';
import LanguageTogglePill from '../components/common/LanguageTogglePill';

const KNOWN_LOCK_STATES = new Set(['CLOCK_TAMPERED', 'LEASE_EXPIRED', 'FROZEN', 'SUSPENDED', 'EXPIRED']);

export function ActivationScreen({
  state,
  email,
  setEmail,
  password,
  setPassword,
  submitting,
  transferPrompt,
  setTransferPrompt,
  authError,
  onActivate,
}) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center p-6 relative">
      <div className="fixed top-5 end-5 z-20">
        <LanguageTogglePill />
      </div>

      <div className="w-full max-w-md bg-[#161717] border border-[#2A2C2C] rounded-xl p-8 space-y-6">
        <div className="space-y-3">
          <img
            src={watarLogoPrimary}
            alt="WATAR"
            className="h-10 w-auto object-contain"
          />
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-white tracking-tight">
              {t('auth.gate.activateTitle')}
            </h1>
            <p className="text-sm text-[#868989]">
              {state === 'INVALID_SIGNATURE'
                ? t('auth.gate.activateSubtitleInvalidSig')
                : t('auth.gate.activateSubtitleDefault')}
            </p>
          </div>
        </div>

        {transferPrompt ? (
          <div className="bg-[#202222] border border-[#F97316]/40 rounded-xl p-4 space-y-4">
            <div className="flex items-start gap-3">
              <ArrowRightLeft className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" strokeWidth={2} />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-white">{t('auth.gate.transferTitle')}</p>
                <p className="text-[#B4B8B8] text-xs leading-relaxed">
                  {t('auth.gate.transferCurrentlyLinked')}{' '}
                  <span className="text-white font-medium" dir="ltr">{transferPrompt.activeDeviceLabel}</span>.{' '}
                  {t('auth.gate.transferRemainingPrefix')}{' '}
                  <span className="text-[#CCFF00] font-semibold watar-numeric">
                    {t('auth.gate.transferRemainingCount', {
                      remaining: transferPrompt.remainingTransfers,
                      max: transferPrompt.maxTransfers,
                    })}
                  </span>.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => onActivate(null, true)}
                className="flex-1 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] font-bold text-sm py-2.5 px-4 rounded-xl transition-colors disabled:opacity-50"
              >
                {submitting ? t('auth.gate.transferring') : t('auth.gate.transferConfirm')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setTransferPrompt(null)}
                className="px-4 py-2.5 rounded-xl bg-[#161717] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-[#B4B8B8] text-sm font-medium"
              >
                {t('common.actions.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => onActivate(e, false)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4B8B8] mb-1.5">
                {t('auth.gate.emailLabel')}
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.gate.emailPlaceholder')}
                className="w-full bg-[#111111] border border-[#2A2C2C] focus:border-[#CCFF00] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none text-start"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4B8B8] mb-1.5">
                {t('auth.gate.passwordLabel')}
              </label>
              <input
                type="password"
                dir="ltr"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.gate.passwordPlaceholder')}
                className="w-full bg-[#111111] border border-[#2A2C2C] focus:border-[#CCFF00] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none text-start"
              />
            </div>

            {authError && (
              <div className="bg-[#F43F5E]/10 border border-[#F43F5E]/40 rounded-xl p-3 text-xs text-[#F43F5E] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#F43F5E]" strokeWidth={2} />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] font-bold text-sm py-3 rounded-xl transition-colors disabled:opacity-50"
            >
              {submitting ? t('auth.gate.activatingBtn') : t('auth.gate.activateBtn')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function LicenseLockScreen({
  state,
  syncing,
  syncFeedback,
  exporting,
  exportFeedback,
  onSyncOnline,
  onExportBackup,
}) {
  const { t } = useLanguage();
  const key = KNOWN_LOCK_STATES.has(state) ? state : 'DEFAULT';
  const title = t(`auth.gate.lockedTitles.${key}`);
  const subtitle = t(`auth.gate.lockedMessages.${key}`);

  return (
    <div
      className="min-h-screen bg-[#111111] text-white flex items-center justify-center p-6 relative"
      data-license-state={state}
    >
      <div className="fixed top-5 end-5 z-20">
        <LanguageTogglePill />
      </div>

      <div className="w-full max-w-lg bg-[#161717] border border-[#2A2C2C] rounded-xl p-8 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#2A2C2C] pb-4">
          <img
            src={watarLogoPrimary}
            alt="WATAR"
            className="h-9 w-auto object-contain"
          />
          <div className="w-10 h-10 rounded-xl bg-[#F43F5E]/10 border border-[#F43F5E]/40 flex items-center justify-center text-[#F43F5E]">
            {state === 'LEASE_EXPIRED'
              ? <WifiOff className="w-5 h-5" strokeWidth={2} />
              : <ShieldAlert className="w-5 h-5" strokeWidth={2} />}
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-white tracking-tight">{title}</h1>
          <p className="text-sm text-[#B4B8B8] leading-relaxed">{subtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={syncing}
            onClick={onSyncOnline}
            className="flex-1 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] font-bold text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} strokeWidth={2} />
            {syncing ? t('auth.gate.syncing') : t('auth.gate.syncOnline')}
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={onExportBackup}
            className="flex-1 bg-[#202222] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-white font-semibold text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#CCFF00]" strokeWidth={2} />
            {exporting ? t('auth.gate.exporting') : t('auth.gate.exportBackup')}
          </button>
        </div>

        {syncFeedback && (
          <p className="text-xs text-[#B4B8B8] bg-[#202222] border border-[#2A2C2C] rounded-xl px-3.5 py-2.5">
            {syncFeedback}
          </p>
        )}

        {exportFeedback && (
          <div
            className={`text-xs rounded-xl px-3.5 py-2.5 border flex items-center gap-2 ${
              exportFeedback.type === 'success'
                ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#10B981]'
                : exportFeedback.type === 'error'
                  ? 'bg-[#F43F5E]/10 border-[#F43F5E]/40 text-[#F43F5E]'
                  : 'bg-[#202222] border-[#2A2C2C] text-[#B4B8B8]'
            }`}
          >
            {exportFeedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2} />}
            <span>{exportFeedback.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}

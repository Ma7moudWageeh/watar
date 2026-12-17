import React from 'react';
import {
  ShieldAlert,
  Download,
  RefreshCw,
  ArrowRightLeft,
  WifiOff,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import watarLogoPrimary from '../assets/branding/watar-logo-primary.png';

const LOCK_META = {
  CLOCK_TAMPERED: {
    title: 'System Clock Tampering Detected',
    subtitle: 'Windows date or time was moved backward. Restore your system clock to current local time and sync online to unlock.'
  },
  LEASE_EXPIRED: {
    title: 'Offline Lease Expired',
    subtitle: 'Your 14-day offline verification window has ended. Connect briefly to the internet to renew your license lease.'
  },
  FROZEN: {
    title: 'Account Temporarily Frozen',
    subtitle: 'Access is paused on this license. Please settle renewal or contact support, then refresh your license status.'
  },
  SUSPENDED: {
    title: 'License Suspended',
    subtitle: 'This license has been suspended. Contact support for assistance, or export a full backup of your gym data below.'
  },
  EXPIRED: {
    title: 'Subscription Expired',
    subtitle: 'Your subscription and grace period have ended. Renew your plan and click Sync License Online to continue.'
  }
};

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
  onActivate
}) {
  return (
    <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[#161717] border border-[#2A2C2C] rounded-xl p-8 space-y-6">
        <div className="space-y-3">
          <img
            src={watarLogoPrimary}
            alt="WATAR"
            className="h-10 w-auto object-contain"
          />
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-white tracking-tight">Activate WATAR</h1>
            <p className="text-sm text-[#868989]">
              {state === 'INVALID_SIGNATURE'
                ? 'Local license signature could not be verified. Sign in again to restore activation.'
                : 'Sign in with your WATAR license account to bind this PC.'}
            </p>
          </div>
        </div>

        {transferPrompt ? (
          <div className="bg-[#202222] border border-[#F97316]/40 rounded-xl p-4 space-y-4">
            <div className="flex items-start gap-3">
              <ArrowRightLeft className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" strokeWidth={2} />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-white">License Active on Another Device</p>
                <p className="text-[#B4B8B8] text-xs">
                  Currently linked to <span className="text-white font-medium">{transferPrompt.activeDeviceLabel}</span>.
                  Transfers remaining this 30-day cycle:{' '}
                  <span className="text-[#CCFF00] font-semibold watar-numeric">
                    {transferPrompt.remainingTransfers} of {transferPrompt.maxTransfers}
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
                {submitting ? 'Transferring...' : 'Confirm Transfer to This PC'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setTransferPrompt(null)}
                className="px-4 py-2.5 rounded-xl bg-[#161717] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-[#B4B8B8] text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => onActivate(e, false)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4B8B8] mb-1.5">
                License Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@gym.com"
                className="w-full bg-[#111111] border border-[#2A2C2C] focus:border-[#CCFF00] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4B8B8] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-[#111111] border border-[#2A2C2C] focus:border-[#CCFF00] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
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
              {submitting ? 'Activating...' : 'Activate License'}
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
  onExportBackup
}) {
  const meta = LOCK_META[state] || {
    title: 'License Locked',
    subtitle: 'Access requires license verification. Sync online or export your backup below.'
  };

  return (
    <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center p-6" data-license-state={state}>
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
          <h1 className="text-xl font-bold text-white tracking-tight">{meta.title}</h1>
          <p className="text-sm text-[#B4B8B8] leading-relaxed">{meta.subtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={syncing}
            onClick={onSyncOnline}
            className="flex-1 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] font-bold text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} strokeWidth={2} />
            {syncing ? 'Syncing...' : 'Sync License Online'}
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={onExportBackup}
            className="flex-1 bg-[#202222] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-white font-semibold text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#CCFF00]" strokeWidth={2} />
            {exporting ? 'Exporting...' : 'Export Full Backup (ZIP)'}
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

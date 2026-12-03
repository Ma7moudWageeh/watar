import React from 'react';
import {
  ShieldAlert,
  KeyRound,
  Download,
  RefreshCw,
  ArrowRightLeft,
  WifiOff,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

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
    subtitle: 'Your subscription and grace period have ended. Renew your plan and click Sync License to continue.'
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
    <div className="min-h-screen bg-[#111111] text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[#161717] border border-[#2a2c2c] rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#a3e635]/10 border border-[#a3e635]/30 flex items-center justify-center text-[#a3e635]">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">Activate Gym Pro</h1>
          <p className="text-sm text-slate-400">
            {state === 'INVALID_SIGNATURE'
              ? 'Local license signature could not be verified. Sign in again to restore activation.'
              : 'Sign in with your Gym Pro license account to bind this PC.'}
          </p>
        </div>

        {transferPrompt ? (
          <div className="bg-[#1d1f1f] border border-amber-500/30 rounded-xl p-4 space-y-4">
            <div className="flex items-start gap-3">
              <ArrowRightLeft className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-white">License Active on Another Device</p>
                <p className="text-slate-400 text-xs">
                  Currently linked to <span className="text-slate-200 font-medium">{transferPrompt.activeDeviceLabel}</span>.
                  Transfers remaining this 30-day cycle:{' '}
                  <span className="text-[#a3e635] font-semibold">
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
                className="flex-1 bg-[#a3e635] hover:bg-[#bef264] text-[#111111] font-bold text-sm py-2.5 px-4 rounded-xl transition-colors disabled:opacity-50"
              >
                {submitting ? 'Transferring...' : 'Confirm Transfer to This PC'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setTransferPrompt(null)}
                className="px-4 py-2.5 rounded-xl bg-[#242626] hover:bg-[#2d3030] text-slate-300 text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => onActivate(e, false)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                License Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@gym.com"
                className="w-full bg-[#111111] border border-[#2a2c2c] focus:border-[#a3e635] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-[#111111] border border-[#2a2c2c] focus:border-[#a3e635] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            {authError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#a3e635] hover:bg-[#bef264] text-[#111111] font-bold text-sm py-3 rounded-xl transition-colors disabled:opacity-50"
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
    <div className="min-h-screen bg-[#111111] text-slate-100 flex items-center justify-center p-6" data-license-state={state}>
      <div className="w-full max-w-lg bg-[#161717] border border-[#2a2c2c] rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <div className="w-11 h-11 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
            {state === 'LEASE_EXPIRED' ? <WifiOff className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">{meta.title}</h1>
          <p className="text-sm text-slate-400 leading-relaxed">{meta.subtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={syncing}
            onClick={onSyncOnline}
            className="flex-1 bg-[#a3e635] hover:bg-[#bef264] text-[#111111] font-bold text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync License Online'}
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={onExportBackup}
            className="flex-1 bg-[#222424] hover:bg-[#2c2f2f] border border-[#363939] text-white font-semibold text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#a3e635]" />
            {exporting ? 'Exporting...' : 'Export Full Backup (ZIP)'}
          </button>
        </div>

        {syncFeedback && (
          <p className="text-xs text-slate-300 bg-[#1d1f1f] border border-[#2a2c2c] rounded-xl px-3.5 py-2.5">
            {syncFeedback}
          </p>
        )}

        {exportFeedback && (
          <div
            className={`text-xs rounded-xl px-3.5 py-2.5 border flex items-center gap-2 ${
              exportFeedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : exportFeedback.type === 'error'
                  ? 'bg-red-500/10 border-red-500/30 text-red-300'
                  : 'bg-[#1d1f1f] border-[#2a2c2c] text-slate-300'
            }`}
          >
            {exportFeedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{exportFeedback.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}

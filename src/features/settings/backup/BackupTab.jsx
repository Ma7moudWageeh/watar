import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Folder,
  FolderOpen,
  Send,
  Clock,
  ShieldCheck,
  ExternalLink,
  Loader2,
  Unlink,
  Download,
  Archive,
  Upload,
  FileSpreadsheet,
  Database,
  ShieldAlert,
} from 'lucide-react';
import { formatDateTime } from '../utils/settingsCalculations';
import { TelegramDisconnectModal } from '../components/TelegramDisconnectModal';

export function BackupTab({
  backupHook,
  telegramHook,
  isOwner,
}) {
  const {
    backupMsg,
    isExportingBackup,
    isRestoringBackup,
    autoBackupData,
    backupFolderPath,
    isOpeningFolder,
    handleOpenBackupFolder,
    handleExportFullBackup,
    handleExportClientsCsv,
    handleExportFinancialsCsv,
    handleExportJson,
    handleImportJson,
    setIsRestoreConfirmOpen,
    setFactoryResetPhrase,
    setFactoryResetError,
    setIsFactoryResetOpen,
  } = backupHook;

  const {
    telegramConfig,
    isTestingTelegram,
    isSendingCode,
    isConfirmingCode,
    isDisconnecting,
    otpSent,
    otpCode,
    telegramMsg,
    setOtpSent,
    setOtpCode,
    setTelegramConfig,
    handleOpenOfficialBot,
    handleSendVerificationCode,
    handleConfirmVerificationCode,
    handleDisconnectTelegram,
    handleOpenDisconnectModal,
    handleConfirmDisconnect,
    handleCloseDisconnectModal,
    disconnectModalOpen,
    disconnectOtpCode,
    setDisconnectOtpCode,
    disconnectCooldown,
    disconnectMaskedChatId,
    disconnectError,
    handleToggleAutoSync,
    handleTestTelegramBackup,
  } = telegramHook;

  return (
    <div className="space-y-6">
      {backupMsg.text && (
        <div
          className={`p-4 rounded border text-sm flex items-center ${
            backupMsg.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-green-500/10 border-green-500/30 text-green-400'
          }`}
        >
          {backupMsg.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 mr-2 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 mr-2 flex-shrink-0" />
          )}
          <span>{backupMsg.text}</span>
        </div>
      )}

      {/* Auto-Backup Status Badge */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-[#161717] rounded-2xl border border-[#2a2c2c] gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-3 w-3 relative flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <div>
            <p className="text-xs font-bold text-white uppercase tracking-wider">Automated Daily Snapshot Engine</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {autoBackupData.latestBackup ? (
                <>
                  Latest Snapshot: <strong className="text-emerald-400 font-mono">{autoBackupData.latestBackup.date}</strong> ({autoBackupData.latestBackup.sizeMB} MB) • Rolling 7-day retention active
                </>
              ) : (
                <>Silent daily snapshots trigger every 24 hours locally regardless of internet connection.</>
              )}
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 flex-shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" /> Protected
        </span>
      </div>

      {/* Local Backup Directory & Storage Management Card */}
      <div className="card p-5 bg-[#161717] rounded-2xl border border-[#2a2c2c] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-brand-accent/10 rounded-xl border border-brand-accent/20 flex-shrink-0">
              <Folder className="w-5 h-5 text-[#CCFF00]" />
            </div>
            <div>
              <h4 className="text-xs font-black font-display uppercase tracking-wider text-white">
                Local Backup Storage Directory
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Automated snapshots trigger every 24 hours locally. Open folder in Explorer to inspect and delete old files to free up disk space.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenBackupFolder}
            disabled={isOpeningFolder}
            className="px-4 py-2 bg-[#202222] hover:bg-[#2a2c2c] active:scale-95 text-white font-bold text-xs rounded-xl border border-[#2a2c2c] hover:border-slate-600 transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer flex-shrink-0"
            title="Open Folder in Windows File Explorer"
          >
            <FolderOpen className="w-4 h-4 text-[#CCFF00]" />
            <span>{isOpeningFolder ? 'Opening…' : 'Open Folder in Explorer'}</span>
          </button>
        </div>

        {backupFolderPath && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-xs font-mono text-slate-300 overflow-x-auto select-all">
            <span className="text-slate-500 flex-shrink-0 font-bold">📁 Path:</span>
            <span className="truncate">{backupFolderPath}</span>
          </div>
        )}
      </div>

      {/* Telegram Cloud Sync Section */}
      <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-6 rounded-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#2a2c2c]">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 bg-sky-500/10 rounded-xl border border-sky-500/20 flex-shrink-0">
              <Send className="w-6 h-6 text-sky-400 rotate-[-20deg]" />
            </div>
            <div>
              <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
                Cloud Backup (Telegram Sync)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Automatically dispatch daily encrypted system snapshots to your personal Telegram account.
              </p>
              {telegramConfig.pendingSync && (
                <p className="text-xs text-amber-400 mt-1 flex items-center gap-1 font-medium">
                  <span>⚠️ Internet was offline during last snapshot. The newest backup will automatically sync as soon as connectivity is restored.</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 flex-wrap self-start lg:self-center">
            {telegramConfig.pendingSync && (
              <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1.5 flex-shrink-0 animate-pulse">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Pending Sync</span>
              </span>
            )}

            {telegramConfig.verified ? (
              <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 flex-shrink-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Active & Verified</span>
              </span>
            ) : (
              <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1.5 flex-shrink-0">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Unverified Destination</span>
              </span>
            )}

            {telegramConfig.verified && (
              <div className="flex items-center gap-2.5 bg-[#161717] px-3.5 py-1.5 rounded-xl border border-[#2a2c2c] flex-shrink-0">
                <span className="text-xs font-bold text-slate-300">Daily Automated Backup</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={telegramConfig.enabled}
                  onClick={handleToggleAutoSync}
                  disabled={!isOwner}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    telegramConfig.enabled ? 'bg-sky-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      telegramConfig.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )}
          </div>
        </div>

        {telegramMsg.text && (
          <div
            className={`p-4 rounded-xl border text-sm flex items-center gap-2.5 ${
              telegramMsg.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-400'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
            }`}
          >
            {telegramMsg.type === 'error' ? (
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            )}
            <span>{telegramMsg.text}</span>
          </div>
        )}

        {telegramConfig.verified ? (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="p-4 bg-[#161717] border border-emerald-500/30 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20 flex-shrink-0">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Verified Destination:
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-400 px-2.5 py-0.5 bg-[#111111] rounded-lg border border-emerald-500/30">
                      {telegramConfig.chatId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Encrypted system archives are securely routed to this personal Telegram account.
                    {telegramConfig.lastSentDate ? (
                      <span className="block text-slate-400 mt-0.5">
                        Last snapshot dispatched: <strong className="text-slate-300 font-mono">{formatDateTime(telegramConfig.lastSentDate)}</strong>
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleOpenOfficialBot}
                  className="py-1.5 px-3 bg-[#202222] hover:bg-[#2a2c2c] border border-slate-700 hover:border-sky-500/50 text-slate-300 hover:text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5 rotate-[-20deg] text-sky-400" />
                  <span>Bot Chat</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={handleTestTelegramBackup}
                  disabled={!isOwner || isTestingTelegram}
                  className="py-2.5 px-5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-lg shadow-sky-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                >
                  {isTestingTelegram ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Compressing & Uploading Snapshot...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 rotate-[-20deg]" />
                      <span>Send Test Backup Now</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDisconnectTelegram}
                  disabled={!isOwner || isDisconnecting}
                  className="py-2.5 px-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 text-red-400 font-bold text-xs rounded-xl active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                >
                  {isDisconnecting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                      <span>Disconnecting...</span>
                    </>
                  ) : (
                    <>
                      <Unlink className="w-4 h-4" />
                      <span>Disconnect / Change Account</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 bg-[#161717] rounded-xl border border-[#2a2c2c] flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-400 text-xs font-black flex items-center justify-center border border-sky-500/30 flex-shrink-0">
                      1
                    </span>
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Step 1: Start Official Bot</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Click to open Telegram, then tap 'Start' to activate communication.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenOfficialBot}
                  className="w-full py-2.5 px-4 bg-[#202222] hover:bg-[#2a2c2c] border border-sky-500/30 hover:border-sky-500 text-sky-400 hover:text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4 rotate-[-20deg]" />
                  <span>Open Official Bot (@AlphaSupportingBot)</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </button>
              </div>

              <div className="p-4 bg-[#161717] rounded-xl border border-[#2a2c2c] flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-400 text-xs font-black flex items-center justify-center border border-sky-500/30 flex-shrink-0">
                      2
                    </span>
                    <label htmlFor="telegram-chat-id" className="text-xs font-bold text-white uppercase tracking-wider">
                      Step 2: Enter Account Link Code (Chat ID)
                    </label>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Paste the numeric Chat ID returned by the bot after tapping Start.
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    id="telegram-chat-id"
                    type="text"
                    value={telegramConfig.chatId}
                    onChange={(e) => setTelegramConfig((prev) => ({ ...prev, chatId: e.target.value }))}
                    placeholder="e.g. 1478770811"
                    disabled={otpSent}
                    className="flex-1 px-4 py-2.5 bg-[#111111] border border-[#2a2c2c] focus:border-sky-500 disabled:opacity-60 rounded-xl text-white text-xs font-mono placeholder:text-slate-600 transition-colors focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSendVerificationCode}
                    disabled={!isOwner || isSendingCode || !telegramConfig.chatId?.trim()}
                    className="py-2.5 px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-lg shadow-sky-600/20 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    {isSendingCode ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 rotate-[-20deg]" />
                        <span>{otpSent ? 'Resend Code' : 'Send Verification Code'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {otpSent && (
              <div className="p-5 bg-[#111111] border border-sky-500/40 rounded-xl space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-[#2a2c2c]">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-sky-400" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                      OTP Handshake Verification
                    </h4>
                  </div>
                  <span className="text-[11px] text-amber-400 font-medium">Valid for 5 minutes</span>
                </div>

                <p className="text-xs text-slate-300">
                  A 6-digit code was sent to your Telegram. Enter it below:
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="px-4 py-2.5 bg-[#161717] border border-sky-500/50 focus:border-sky-400 rounded-xl text-white text-center text-lg font-mono tracking-widest placeholder:text-slate-600 transition-colors focus:outline-none w-full sm:w-44"
                  />

                  <button
                    type="button"
                    onClick={handleConfirmVerificationCode}
                    disabled={!isOwner || isConfirmingCode || otpCode.trim().length !== 6}
                    className="py-2.5 px-6 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                  >
                    {isConfirmingCode ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Confirming...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirm & Connect</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                    }}
                    className="text-xs text-slate-400 hover:text-white transition-colors py-2 px-3 text-center sm:text-left"
                  >
                    Change Chat ID
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export Full Backup */}
        <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-brand-accent/10 rounded-xl border border-brand-accent/20">
              <Download className="w-6 h-6 text-brand-accent" />
            </div>
            <div>
              <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">Export Full Backup</h3>
              <p className="text-xs text-slate-400">Consolidated all-in-one system archive (.zip)</p>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Includes database, all athlete profile photos, and WhatsApp messaging preferences.
          </p>
          <button
            onClick={handleExportFullBackup}
            disabled={!isOwner || isExportingBackup}
            className="w-full py-2.5 px-4 bg-[#CCFF00] hover:bg-[#b8e600] active:scale-[0.99] disabled:opacity-50 text-black font-black uppercase tracking-wider text-xs rounded-xl shadow-lg shadow-[#CCFF00]/10 transition-all flex items-center justify-center gap-2"
          >
            {isExportingBackup ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Archiving Assets & Compressing...</span>
              </>
            ) : (
              <>
                <Archive className="w-4 h-4" />
                <span>Export Full Backup (.zip)</span>
              </>
            )}
          </button>
        </div>

        {/* Restore Full Backup */}
        <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20">
              <Upload className="w-6 h-6 text-rose-400" />
            </div>
            <div>
              <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">Restore From Backup</h3>
              <p className="text-xs text-slate-400">Unpacks and restores full archive package.</p>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Replaces current database, athlete photos, and configurations with a verified backup.
          </p>
          <button
            onClick={() => setIsRestoreConfirmOpen(true)}
            disabled={!isOwner || isRestoringBackup}
            className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-500 active:scale-[0.99] disabled:opacity-50 text-white font-black uppercase tracking-wider text-xs rounded-xl shadow-lg shadow-rose-600/20 transition-all flex items-center justify-center gap-2"
          >
            {isRestoringBackup ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying & Restoring...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>Restore From Backup</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Data Export Section */}
      <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-brand-success/10 rounded border border-brand-success/20">
            <FileSpreadsheet className="w-6 h-6 text-brand-success" />
          </div>
          <div>
            <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">CSV Data Export</h3>
            <p className="text-xs text-slate-400">Export system records for spreadsheet analysis (Excel, Google Sheets).</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <button
            onClick={handleExportClientsCsv}
            disabled={!isOwner}
            className="py-3 px-4 bg-[#161717] hover:bg-[#202222] disabled:opacity-50 text-white font-medium rounded border border-[#2a2c2c] flex items-center justify-center transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 mr-2 text-brand-success" /> Export Clients Roster (.CSV)
          </button>
          <button
            onClick={handleExportFinancialsCsv}
            disabled={!isOwner}
            className="py-3 px-4 bg-[#161717] hover:bg-[#202222] disabled:opacity-50 text-white font-medium rounded border border-[#2a2c2c] flex items-center justify-center transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 mr-2 text-brand-success" /> Export Financial Ledger (.CSV)
          </button>
        </div>
      </div>

      {/* JSON Export / Import */}
      <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-[#8B5CF6]/10 rounded border border-[#8B5CF6]/20">
            <Database className="w-6 h-6 text-[#8B5CF6]" />
          </div>
          <div>
            <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">JSON Data Transfer</h3>
            <p className="text-xs text-slate-400">Portable export/import of business records (no password hashes).</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <button
            onClick={handleExportJson}
            disabled={!isOwner}
            className="py-3 px-4 bg-[#161717] hover:bg-[#202222] disabled:opacity-50 text-white font-medium rounded border border-[#2a2c2c] flex items-center justify-center transition-colors"
          >
            <Download className="w-4 h-4 mr-2 text-[#8B5CF6]" /> Export Data (JSON)
          </button>
          <button
            onClick={handleImportJson}
            disabled={!isOwner}
            className="py-3 px-4 bg-[#161717] hover:bg-[#202222] disabled:opacity-50 text-white font-medium rounded border border-[#2a2c2c] flex items-center justify-center transition-colors"
          >
            <Upload className="w-4 h-4 mr-2 text-[#8B5CF6]" /> Import Data (JSON)
          </button>
        </div>
      </div>

      {/* Factory Reset -- Owner only */}
      {isOwner && (
        <div className="card p-6 bg-brand-panel border border-brand-danger/40 space-y-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-brand-danger/10 rounded border border-brand-danger/20">
              <ShieldAlert className="w-6 h-6 text-brand-danger" />
            </div>
            <div>
              <h3 className="text-lg font-black font-display uppercase tracking-wider text-brand-danger">Reset All Application Data</h3>
              <p className="text-xs text-slate-400">Wipes clients, subscriptions, payments, expenses, and staff. Keeps owner account.</p>
            </div>
          </div>
          <button
            onClick={() => {
              setFactoryResetPhrase('');
              setFactoryResetError('');
              setIsFactoryResetOpen(true);
            }}
            className="w-full py-2.5 px-4 bg-brand-danger hover:bg-red-600 text-white font-semibold rounded shadow transition-colors"
          >
            Reset All Data…
          </button>
        </div>
      )}

      <TelegramDisconnectModal
        isOpen={Boolean(disconnectModalOpen)}
        otpCode={disconnectOtpCode || ''}
        setOtpCode={setDisconnectOtpCode}
        cooldownSeconds={disconnectCooldown || 0}
        maskedChatId={disconnectMaskedChatId || ''}
        busy={Boolean(isDisconnecting)}
        error={disconnectError || ''}
        onResendOtp={handleOpenDisconnectModal || handleDisconnectTelegram}
        onConfirm={handleConfirmDisconnect}
        onClose={handleCloseDisconnectModal}
      />
    </div>
  );
}

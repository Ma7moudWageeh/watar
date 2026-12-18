import React from 'react';
import { AlertTriangle, CheckCircle2, Folder, FolderOpen } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { TelegramDisconnectModal } from '../components/TelegramDisconnectModal';
import { TelegramCloudSyncCard } from './TelegramCloudSyncCard';
import { BackupExportCards } from './BackupExportCards';

export function BackupTab({ backupHook, telegramHook, isOwner }) {
  const { t } = useLanguage();
  const {
    backupMsg,
    autoBackupData,
    backupFolderPath,
    isOpeningFolder,
    handleOpenBackupFolder,
  } = backupHook;

  const {
    isDisconnecting,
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
            <AlertTriangle className="w-5 h-5 me-2 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 me-2 flex-shrink-0" />
          )}
          <span>{backupMsg.text}</span>
        </div>
      )}

      {/* Auto-Backup Status Badge */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-[#161717] rounded-2xl border border-[#2a2c2c] gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-3 w-3 relative flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
          </span>
          <div>
            <p className="text-xs font-bold text-white uppercase tracking-wider">{t('settingsBackup.snapshot.title')}</p>
            <p className="text-xs text-slate-400 mt-0.5 watar-numeric">
              {autoBackupData.latestBackup ? (
                <>
                  {t('settingsBackup.snapshot.latest')}{' '}
                  <strong className="text-emerald-400 font-mono" dir="ltr">{autoBackupData.latestBackup.date}</strong>{' '}
                  {t('settingsBackup.snapshot.retention', { size: autoBackupData.latestBackup.sizeMB })}
                </>
              ) : (
                t('settingsBackup.snapshot.fallback')
              )}
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 flex-shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" /> {t('settingsBackup.snapshot.protectedBadge')}
        </span>
      </div>

      {/* Local Backup Directory Card */}
      <div className="card p-5 bg-[#161717] rounded-2xl border border-[#2a2c2c] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-brand-accent/10 rounded-xl border border-brand-accent/20 flex-shrink-0">
              <Folder className="w-5 h-5 text-[#CCFF00]" />
            </div>
            <div>
              <h4 className="text-xs font-black font-display uppercase tracking-wider text-white">
                {t('settingsBackup.localFolder.title')}
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">{t('settingsBackup.localFolder.subtitle')}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenBackupFolder}
            disabled={isOpeningFolder}
            className="px-4 py-2 bg-[#202222] hover:bg-[#2a2c2c] active:scale-95 text-white font-bold text-xs rounded-xl border border-[#2a2c2c] hover:border-slate-600 transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer flex-shrink-0"
            title={t('settingsBackup.localFolder.openTooltip')}
          >
            <FolderOpen className="w-4 h-4 text-[#CCFF00]" />
            <span>{isOpeningFolder ? t('settingsBackup.localFolder.opening') : t('settingsBackup.localFolder.openBtn')}</span>
          </button>
        </div>

        {backupFolderPath && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 bg-[#242626] border border-[#2a2c2c] rounded-xl text-xs font-mono text-slate-300 overflow-x-auto select-all">
            <span className="text-slate-500 flex-shrink-0 font-bold">{t('settingsBackup.localFolder.pathLabel')}</span>
            <span className="truncate" dir="ltr">{backupFolderPath}</span>
          </div>
        )}
      </div>

      <TelegramCloudSyncCard telegramHook={telegramHook} isOwner={isOwner} />
      <BackupExportCards backupHook={backupHook} isOwner={isOwner} />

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

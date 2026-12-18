import React from 'react';
import { Download, Archive, Upload, FileSpreadsheet, Database, ShieldAlert, Loader2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

export function BackupExportCards({ backupHook, isOwner }) {
  const { t } = useLanguage();
  const {
    isExportingBackup,
    isRestoringBackup,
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

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-brand-accent/10 rounded-xl border border-brand-accent/20">
              <Download className="w-6 h-6 text-brand-accent" />
            </div>
            <div>
              <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
                {t('settingsBackup.exportRestore.exportZipTitle')}
              </h3>
              <p className="text-xs text-slate-400">{t('settingsBackup.exportRestore.exportZipSubtitle')}</p>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">{t('settingsBackup.exportRestore.exportZipDesc')}</p>
          <button
            onClick={handleExportFullBackup}
            disabled={!isOwner || isExportingBackup}
            className="w-full py-2.5 px-4 bg-[#CCFF00] hover:bg-[#b8e600] active:scale-[0.99] disabled:opacity-50 text-black font-black uppercase tracking-wider text-xs rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {isExportingBackup ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('settingsBackup.exportRestore.exportingZipBtn')}</span>
              </>
            ) : (
              <>
                <Archive className="w-4 h-4" />
                <span>{t('settingsBackup.exportRestore.exportZipBtn')}</span>
              </>
            )}
          </button>
        </div>

        <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20">
              <Upload className="w-6 h-6 text-rose-400" />
            </div>
            <div>
              <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
                {t('settingsBackup.exportRestore.restoreTitle')}
              </h3>
              <p className="text-xs text-slate-400">{t('settingsBackup.exportRestore.restoreSubtitle')}</p>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">{t('settingsBackup.exportRestore.restoreDesc')}</p>
          <button
            onClick={() => setIsRestoreConfirmOpen(true)}
            disabled={!isOwner || isRestoringBackup}
            className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-500 active:scale-[0.99] disabled:opacity-50 text-white font-black uppercase tracking-wider text-xs rounded-xl transition-all flex items-center justify-center gap-2"
          >
            {isRestoringBackup ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('settingsBackup.exportRestore.restoringBtn')}</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>{t('settingsBackup.exportRestore.restoreBtn')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-brand-success/10 rounded border border-brand-success/20">
            <FileSpreadsheet className="w-6 h-6 text-brand-success" />
          </div>
          <div>
            <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
              {t('settingsBackup.exportRestore.csvTitle')}
            </h3>
            <p className="text-xs text-slate-400">{t('settingsBackup.exportRestore.csvSubtitle')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <button
            onClick={handleExportClientsCsv}
            disabled={!isOwner}
            className="py-3 px-4 bg-[#161717] hover:bg-[#202222] disabled:opacity-50 text-white font-medium rounded border border-[#2a2c2c] flex items-center justify-center transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 me-2 text-brand-success" /> {t('settingsBackup.exportRestore.exportClientsCsv')}
          </button>
          <button
            onClick={handleExportFinancialsCsv}
            disabled={!isOwner}
            className="py-3 px-4 bg-[#161717] hover:bg-[#202222] disabled:opacity-50 text-white font-medium rounded border border-[#2a2c2c] flex items-center justify-center transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 me-2 text-brand-success" /> {t('settingsBackup.exportRestore.exportFinancialsCsv')}
          </button>
        </div>
      </div>

      <div className="card p-6 bg-brand-panel border-[#2a2c2c] space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#8B5CF6]/10 rounded border border-[#8B5CF6]/20">
            <Database className="w-6 h-6 text-[#8B5CF6]" />
          </div>
          <div>
            <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
              {t('settingsBackup.exportRestore.jsonTitle')}
            </h3>
            <p className="text-xs text-slate-400">{t('settingsBackup.exportRestore.jsonSubtitle')}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <button
            onClick={handleExportJson}
            disabled={!isOwner}
            className="py-3 px-4 bg-[#161717] hover:bg-[#202222] disabled:opacity-50 text-white font-medium rounded border border-[#2a2c2c] flex items-center justify-center transition-colors"
          >
            <Download className="w-4 h-4 me-2 text-[#8B5CF6]" /> {t('settingsBackup.exportRestore.exportJsonBtn')}
          </button>
          <button
            onClick={handleImportJson}
            disabled={!isOwner}
            className="py-3 px-4 bg-[#161717] hover:bg-[#202222] disabled:opacity-50 text-white font-medium rounded border border-[#2a2c2c] flex items-center justify-center transition-colors"
          >
            <Upload className="w-4 h-4 me-2 text-[#8B5CF6]" /> {t('settingsBackup.exportRestore.importJsonBtn')}
          </button>
        </div>
      </div>

      {isOwner && (
        <div className="card p-6 bg-brand-panel border border-brand-danger/40 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-brand-danger/10 rounded border border-brand-danger/20">
              <ShieldAlert className="w-6 h-6 text-brand-danger" />
            </div>
            <div>
              <h3 className="text-lg font-black font-display uppercase tracking-wider text-brand-danger">
                {t('settingsBackup.exportRestore.dangerTitle')}
              </h3>
              <p className="text-xs text-slate-400">{t('settingsBackup.exportRestore.dangerSubtitle')}</p>
            </div>
          </div>
          <button
            onClick={() => {
              setFactoryResetPhrase('');
              setFactoryResetError('');
              setIsFactoryResetOpen(true);
            }}
            className="w-full py-2.5 px-4 bg-brand-danger hover:bg-red-600 text-white font-semibold rounded transition-colors"
          >
            {t('settingsBackup.exportRestore.dangerBtn')}
          </button>
        </div>
      )}
    </>
  );
}

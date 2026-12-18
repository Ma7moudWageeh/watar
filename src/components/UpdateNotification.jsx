import React from 'react';
import { X, Download, RefreshCw, Info, AlertTriangle } from 'lucide-react';
import { useUpdater } from '../context/UpdaterContext';
import { useLanguage } from '../context/LanguageContext';

export default function UpdateNotification() {
  const {
    status,
    version,
    percent,
    error,
    toastDismissed,
    dismissToast,
    downloadUpdate,
    installUpdate,
    retryDownload,
  } = useUpdater();
  const { t } = useLanguage();

  if (status === 'idle' || toastDismissed) return null;

  return (
    <div
      data-testid="update-toast"
      className="fixed top-6 end-6 z-50 w-96 bg-[#161717] border border-[#2A2C2C] rounded-xl overflow-hidden"
    >
      <div className="p-4">
        {status === 'available' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#202222] border border-[#2A2C2C] flex items-center justify-center shrink-0">
                  <Info className="w-5 h-5 text-[#CCFF00]" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">{t('common.updater.toastAvailable')}</h3>
                  <p className="text-[#868989] text-xs watar-numeric">
                    {version ? t('common.updater.toastAvailableDesc', { version }) : t('common.updater.toastAvailableFallback')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissToast}
                aria-label={t('common.updater.dismissToastAria')}
                className="text-[#868989] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <button
              type="button"
              onClick={downloadUpdate}
              className="w-full bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" strokeWidth={2} /> {t('common.updater.downloadBtn')}
            </button>
          </div>
        )}

        {status === 'downloading' && (
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#202222] border border-[#2A2C2C] flex items-center justify-center shrink-0">
              <Download className="w-5 h-5 text-[#CCFF00]" strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center mb-1.5">
                <h3 className="text-white font-bold text-xs watar-numeric">
                  {version
                    ? t('common.updater.toastDownloading', { version: `v${version}` })
                    : t('common.updater.toastDownloadingFallback')}
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[#CCFF00] text-xs font-bold watar-numeric">
                    {Math.round(percent)}%
                  </span>
                  <button
                    type="button"
                    onClick={dismissToast}
                    aria-label={t('common.updater.dismissToastAria')}
                    className="text-[#868989] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                </div>
              </div>
              <div className="w-full bg-[#202222] rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-[#CCFF00] h-1.5 rounded-full transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {status === 'downloaded' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#202222] border border-[#CCFF00]/40 flex items-center justify-center shrink-0">
                  <RefreshCw className="w-5 h-5 text-[#CCFF00]" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">{t('common.updater.toastDownloaded')}</h3>
                  <p className="text-[#868989] text-xs watar-numeric">
                    {version ? t('common.updater.toastDownloadedDesc', { version }) : t('common.updater.toastDownloadedFallback')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissToast}
                aria-label={t('common.updater.dismissToastAria')}
                className="text-[#868989] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <button
              type="button"
              onClick={installUpdate}
              className="w-full bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={2} /> {t('common.updater.restartBtn')}
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#F43F5E]/10 border border-[#F43F5E]/40 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-[#F43F5E]" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-white font-bold text-sm">{t('common.updater.toastError')}</h3>
                  <p className="text-[#B4B8B8] text-xs truncate">
                    {error || t('common.updater.toastErrorFallback')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissToast}
                aria-label={t('common.updater.dismissToastAria')}
                className="text-[#868989] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <button
              type="button"
              onClick={retryDownload}
              className="w-full bg-[#202222] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#CCFF00]" strokeWidth={2} /> {t('common.updater.retryBtn')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

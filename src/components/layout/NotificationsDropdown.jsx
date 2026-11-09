import React from 'react';
import { Sparkles, Bell, RefreshCw, Download, Info, ExternalLink } from 'lucide-react';

export default function NotificationsDropdown({
  isOpen,
  activeNotices,
  isUpdateVisible,
  isReleaseVisible,
  updateDownloaded,
  updateInfo,
  updateProgress,
  latestRelease,
  handleClearAll,
  handleDownloadUpdate,
  handleInstallUpdate,
  handleOpenReleaseModal,
}) {
  if (!isOpen) return null;

  return (
    <div className="absolute right-0 mt-2 w-96 bg-[#1d1f1f] border border-[#2a2c2c] rounded-xl shadow-2xl z-50 max-h-[520px] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2c2c] bg-[#161717]">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wide">System Updates</h3>
          {activeNotices.length > 0 && (
            <span className="bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {activeNotices.length}
            </span>
          )}
        </div>
        {activeNotices.length > 0 && (
          <button
            onClick={handleClearAll}
            className="text-xs text-sky-400 hover:text-sky-300 transition-colors font-medium cursor-pointer"
          >
            Dismiss All
          </button>
        )}
      </div>

      {/* Scrollable Content */}
      <div className="overflow-y-auto max-h-[440px] scrollbar-thin scrollbar-thumb-[#2a2c2c] scrollbar-track-transparent divide-y divide-[#2a2c2c]">
        {activeNotices.length === 0 ? (
          <div className="px-4 py-8 text-center text-slate-400">
            <Bell className="w-10 h-10 mx-auto mb-2 opacity-30 text-slate-500" />
            <p className="text-sm font-bold text-slate-300">System is Up to Date</p>
            <p className="text-xs text-slate-500 mt-1">No pending updates or new releases</p>
          </div>
        ) : (
          <div className="py-1">
            {/* Live App Update Available */}
            {isUpdateVisible && (
              <div className="p-3 bg-blue-500/10 border-l-4 border-blue-500 mb-1">
                <div className="flex items-start space-x-3">
                  <Sparkles className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-white">
                        {updateDownloaded
                          ? 'Update Ready to Install'
                          : `Update Available (${updateInfo?.version ? `v${updateInfo.version}` : 'New Version'})`}
                      </p>
                      <span className="bg-blue-500/20 text-blue-400 text-[10px] font-bold px-1.5 py-0.5 rounded">New</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {updateDownloaded
                        ? 'Update downloaded. Restart the app to apply.'
                        : 'A new version of Gym Pro is ready to download.'}
                    </p>
                    {updateProgress !== null && !updateDownloaded && (
                      <div className="mt-2">
                        <div className="flex justify-between text-[10px] text-blue-400 font-bold mb-1">
                          <span>Downloading...</span>
                          <span>{Math.round(updateProgress)}%</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-blue-500 h-1.5 rounded-full transition-all"
                            style={{ width: `${updateProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="mt-2 flex gap-2">
                      {updateDownloaded ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInstallUpdate();
                          }}
                          className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Restart & Install
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadUpdate();
                          }}
                          className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Download Update
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Official System Release & Changelog Card */}
            {isReleaseVisible && (
              <div className="p-4 hover:bg-[#202222] transition-colors border-l-4 border-[#CCFF00]">
                <div className="flex items-start space-x-3">
                  <Info className="w-5 h-5 text-[#CCFF00] mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-white">
                        Official Release v{latestRelease.version}
                      </p>
                      <span className="bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/30 text-[10px] font-bold px-1.5 py-0.5 rounded">
                        Installed
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 font-medium">{latestRelease.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Released {latestRelease.releaseDate}</p>

                    <button
                      onClick={() => handleOpenReleaseModal(latestRelease.version)}
                      className="mt-3 px-3 py-1.5 bg-[#2a2c2c] hover:bg-[#323535] text-slate-200 hover:text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#CCFF00]" /> View What's New
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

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
    <div className="absolute right-0 mt-2 w-96 bg-[#161717] border border-[#2A2C2C] rounded-xl z-50 max-h-[520px] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A2C2C] bg-[#202222]">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-[#CCFF00]" strokeWidth={2} />
          <h3 className="text-sm font-bold text-white uppercase tracking-wide">System Updates</h3>
          {activeNotices.length > 0 && (
            <span className="bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/40 text-[10px] font-bold px-2 py-0.5 rounded-full watar-numeric">
              {activeNotices.length}
            </span>
          )}
        </div>
        {activeNotices.length > 0 && (
          <button
            onClick={handleClearAll}
            className="text-xs text-[#B4B8B8] hover:text-white transition-colors font-medium cursor-pointer"
          >
            Dismiss All
          </button>
        )}
      </div>

      {/* Scrollable Content */}
      <div className="overflow-y-auto max-h-[440px] divide-y divide-[#2A2C2C]">
        {activeNotices.length === 0 ? (
          <div className="px-4 py-8 text-center text-[#868989]">
            <Bell className="w-10 h-10 mx-auto mb-2 opacity-40 text-[#868989]" strokeWidth={2} />
            <p className="text-sm font-bold text-[#B4B8B8]">System is Up to Date</p>
            <p className="text-xs text-[#868989] mt-1">No pending updates or new releases</p>
          </div>
        ) : (
          <div className="py-1">
            {isUpdateVisible && (
              <div className="p-4 bg-[#202222] border-l-[3px] border-[#CCFF00] mb-1">
                <div className="flex items-start space-x-3">
                  <Sparkles className="w-5 h-5 text-[#CCFF00] mt-0.5 flex-shrink-0" strokeWidth={2} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-white">
                        {updateDownloaded
                          ? 'Update Ready to Install'
                          : `Update Available (${updateInfo?.version ? `v${updateInfo.version}` : 'New Version'})`}
                      </p>
                      <span className="bg-[#CCFF00]/15 text-[#CCFF00] text-[10px] font-bold px-1.5 py-0.5 rounded">New</span>
                    </div>
                    <p className="text-xs text-[#B4B8B8] mt-0.5">
                      {updateDownloaded
                        ? 'Update downloaded. Restart the app to apply.'
                        : 'A new version of WATAR is ready to download.'}
                    </p>
                    {updateProgress !== null && !updateDownloaded && (
                      <div className="mt-2">
                        <div className="flex justify-between text-[10px] text-[#CCFF00] font-bold mb-1 watar-numeric">
                          <span>Downloading...</span>
                          <span>{Math.round(updateProgress)}%</span>
                        </div>
                        <div className="w-full bg-[#111111] rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-[#CCFF00] h-1.5 rounded-full transition-all"
                            style={{ width: `${updateProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="mt-2.5 flex gap-2">
                      {updateDownloaded ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInstallUpdate();
                          }}
                          className="px-3 py-1.5 bg-[#10B981] hover:bg-[#059669] text-[#111111] rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" strokeWidth={2} /> Restart and Install
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadUpdate();
                          }}
                          className="px-3 py-1.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" strokeWidth={2} /> Download Update
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isReleaseVisible && (
              <div className="p-4 hover:bg-[#202222] transition-colors border-l-[3px] border-[#CCFF00]">
                <div className="flex items-start space-x-3">
                  <Info className="w-5 h-5 text-[#CCFF00] mt-0.5 flex-shrink-0" strokeWidth={2} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-white watar-numeric">
                        Official Release v{latestRelease.version}
                      </p>
                      <span className="bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/30 text-[10px] font-bold px-1.5 py-0.5 rounded">
                        Installed
                      </span>
                    </div>
                    <p className="text-xs text-[#B4B8B8] mt-1 font-medium font-arabic">{latestRelease.title}</p>
                    <p className="text-[11px] text-[#868989] mt-0.5">Released {latestRelease.releaseDate}</p>

                    <button
                      onClick={() => handleOpenReleaseModal(latestRelease.version)}
                      className="mt-3 px-3 py-1.5 bg-[#202222] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#CCFF00]" strokeWidth={2} /> View Release Notes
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

import React from 'react';
import { Sparkles, Bell, RefreshCw, Download, Info, ExternalLink, AlertTriangle, MessageSquare, Check } from 'lucide-react';

const hasArabic = (text) => /[\u0600-\u06FF]/.test(String(text || ''));

function formatMessageTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
}

export default function NotificationsDropdown({
  isOpen,
  totalVisibleItems = 0,
  isUpdateVisible = false,
  isReleaseVisible = false,
  updaterStatus = 'idle',
  updaterVersion = null,
  updaterPercent = 0,
  updaterError = null,
  adminMessages = [],
  readAdminMessageIds = [],
  latestRelease,
  handleClearAll,
  handleDownloadUpdate,
  handleInstallUpdate,
  handleRetryUpdate,
  handleMarkAdminMessageRead,
  handleOpenReleaseModal,
}) {
  if (!isOpen) return null;

  const canClear = isReleaseVisible || adminMessages.some((m) => !readAdminMessageIds.includes(m.id));
  const versionLabel = updaterVersion ? `v${updaterVersion}` : 'new version';

  return (
    <div
      data-testid="notifications-dropdown"
      className="absolute right-0 mt-2 w-96 bg-[#161717] border border-[#2A2C2C] rounded-xl z-50 max-h-[540px] overflow-hidden flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A2C2C] bg-[#202222]">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-[#CCFF00]" strokeWidth={2} />
          <h3 className="text-sm font-bold text-white uppercase tracking-wide">System Notices</h3>
          {totalVisibleItems > 0 && (
            <span className="bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/40 text-[10px] font-bold px-2 py-0.5 rounded-full watar-numeric">
              {totalVisibleItems}
            </span>
          )}
        </div>
        {canClear && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs text-[#B4B8B8] hover:text-white transition-colors font-medium cursor-pointer"
          >
            Mark All Read
          </button>
        )}
      </div>

      {/* Scrollable Content */}
      <div className="overflow-y-auto max-h-[460px] divide-y divide-[#2A2C2C]">
        {totalVisibleItems === 0 ? (
          <div className="px-4 py-8 text-center text-[#868989]">
            <Bell className="w-10 h-10 mx-auto mb-2 opacity-40 text-[#868989]" strokeWidth={2} />
            <p className="text-sm font-bold text-[#B4B8B8]">System is Up to Date</p>
            <p className="text-xs text-[#868989] mt-1">No pending updates or messages</p>
          </div>
        ) : (
          <>
            {/* Pinned Auto-Updater Card */}
            {isUpdateVisible && (
              <div
                data-testid="dropdown-update-card"
                className="p-4 bg-[#202222] border-l-[3px] border-[#CCFF00]"
              >
                <div className="flex items-start space-x-3">
                  {updaterStatus === 'error' ? (
                    <AlertTriangle className="w-5 h-5 text-[#F43F5E] mt-0.5 shrink-0" strokeWidth={2} />
                  ) : (
                    <Sparkles className="w-5 h-5 text-[#CCFF00] mt-0.5 shrink-0" strokeWidth={2} />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-white watar-numeric">
                        {updaterStatus === 'downloaded'
                          ? `WATAR ${versionLabel} ready`
                          : updaterStatus === 'downloading'
                            ? `Downloading ${versionLabel}... ${Math.round(updaterPercent)}%`
                            : updaterStatus === 'error'
                              ? 'Update Download Error'
                              : `WATAR ${versionLabel} available`}
                      </p>
                      <span className="bg-[#CCFF00]/15 text-[#CCFF00] text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">
                        Update
                      </span>
                    </div>

                    {updaterStatus === 'available' && (
                      <p className="text-xs text-[#B4B8B8] mt-1">
                        A new official WATAR update is ready to download.
                      </p>
                    )}

                    {updaterStatus === 'downloading' && (
                      <div className="mt-2.5">
                        <div className="w-full bg-[#111111] border border-[#2A2C2C] rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-[#CCFF00] h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(100, Math.max(0, updaterPercent))}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {updaterStatus === 'downloaded' && (
                      <p className="text-xs text-[#B4B8B8] mt-1">
                        Download complete. Restart WATAR to install now.
                      </p>
                    )}

                    {updaterStatus === 'error' && (
                      <p className="text-xs text-[#F43F5E] mt-1 break-words">
                        {updaterError || 'Failed to download update.'}
                      </p>
                    )}

                    <div className="mt-3 flex gap-2">
                      {updaterStatus === 'available' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadUpdate();
                          }}
                          className="px-3 py-1.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" strokeWidth={2} /> Download Update
                        </button>
                      )}

                      {updaterStatus === 'downloaded' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInstallUpdate();
                          }}
                          className="px-3 py-1.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" strokeWidth={2} /> Restart & Install Now
                        </button>
                      )}

                      {updaterStatus === 'error' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRetryUpdate();
                          }}
                          className="px-3 py-1.5 bg-[#161717] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-[#CCFF00]" strokeWidth={2} /> Retry Download
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Admin In-App Messages */}
            {adminMessages.map((msg) => {
              const isRead = readAdminMessageIds.includes(msg.id);
              const arabic = hasArabic(msg.title) || hasArabic(msg.body);
              return (
                <div
                  key={msg.id}
                  data-testid={`admin-message-${msg.id}`}
                  onClick={() => {
                    if (!isRead && handleMarkAdminMessageRead) {
                      handleMarkAdminMessageRead(msg.id);
                    }
                  }}
                  className={`p-4 transition-colors cursor-pointer ${
                    isRead ? 'bg-[#161717] hover:bg-[#202222]/60' : 'bg-[#202222] hover:bg-[#202222]'
                  } ${msg.is_urgent ? 'border-l-[3px] border-[#CCFF00]' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <MessageSquare
                      className={`w-4 h-4 mt-0.5 shrink-0 ${isRead ? 'text-[#868989]' : 'text-[#CCFF00]'}`}
                      strokeWidth={2}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {!isRead && (
                            <span
                              data-testid={`unread-dot-${msg.id}`}
                              className="w-2 h-2 rounded-full bg-[#CCFF00] shrink-0"
                            />
                          )}
                          <p
                            dir="auto"
                            className={`text-sm font-bold text-white truncate ${arabic ? 'font-arabic' : ''}`}
                          >
                            {msg.title || 'WATAR Notice'}
                          </p>
                        </div>
                        {msg.is_urgent && (
                          <span className="bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/40 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0">
                            Urgent
                          </span>
                        )}
                      </div>

                      <p
                        dir="auto"
                        className={`text-xs text-[#B4B8B8] mt-1 leading-relaxed whitespace-pre-wrap ${
                          arabic ? 'font-arabic' : ''
                        }`}
                      >
                        {msg.body}
                      </p>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#868989] watar-numeric">
                          {formatMessageTime(msg.created_at)}
                        </span>
                        {!isRead && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkAdminMessageRead?.(msg.id);
                            }}
                            className="text-[11px] font-bold text-[#CCFF00] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" strokeWidth={2} /> Mark as Read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Official Installed Release Card */}
            {isReleaseVisible && latestRelease && (
              <div className="p-4 hover:bg-[#202222] transition-colors">
                <div className="flex items-start space-x-3">
                  <Info className="w-5 h-5 text-[#CCFF00] mt-0.5 shrink-0" strokeWidth={2} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-white watar-numeric">
                        WATAR v{latestRelease.version}
                      </p>
                      <span className="bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/30 text-[10px] font-bold px-1.5 py-0.5 rounded">
                        Installed
                      </span>
                    </div>
                    <p className="text-xs text-[#B4B8B8] mt-1 font-medium font-arabic" dir="auto">
                      {latestRelease.title}
                    </p>
                    <p className="text-[11px] text-[#868989] mt-0.5 font-arabic" dir="auto">
                      {latestRelease.releaseDate}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleOpenReleaseModal(latestRelease.version)}
                      className="mt-3 px-3 py-1.5 bg-[#202222] hover:bg-[#2A2C2C] border border-[#2A2C2C] text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#CCFF00]" strokeWidth={2} /> View Release Notes
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

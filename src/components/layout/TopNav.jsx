import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Bell } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import CheckInModal from '../CheckInModal';
import WhatsNewModal from '../modals/WhatsNewModal';
import NotificationsDropdown from './NotificationsDropdown';
import { useTopNavNotifications } from './useTopNavNotifications';

const TopNav = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState('1.0.0');

  const {
    notificationRef,
    notificationOpen,
    setNotificationOpen,
    unreadCount,
    totalVisibleItems,
    isUpdateVisible,
    isReleaseVisible,
    updaterStatus,
    updaterVersion,
    updaterPercent,
    updaterError,
    adminMessages,
    readAdminMessageIds,
    latestRelease,
    toggleNotificationDropdown,
    handleClearAll,
    handleDownloadUpdate,
    handleInstallUpdate,
    handleRetryUpdate,
    handleMarkAdminMessageRead,
  } = useTopNavNotifications();

  const handleOpenReleaseModal = (version) => {
    setSelectedVersion(version || latestRelease.version);
    setWhatsNewOpen(true);
    setNotificationOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="fixed top-0 right-0 left-64 h-16 bg-[#161717] border-b border-[#2A2C2C] z-10 flex items-center justify-between px-8">
        <div className="flex-1" />

        <div className="flex items-center space-x-5">
          {/* System Updates, Admin Messages & Releases Bell */}
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              onClick={toggleNotificationDropdown}
              className="relative p-2 text-[#868989] hover:text-white hover:bg-[#202222] rounded-xl transition-colors cursor-pointer"
              title="System Notices and Updates"
              aria-label="System Notices and Updates"
            >
              <Bell className="w-5 h-5" strokeWidth={2} />
              {unreadCount > 0 && (
                <span
                  data-testid="bell-badge"
                  className="absolute -top-1 -right-1 bg-[#CCFF00] text-[#111111] text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#161717] watar-numeric"
                >
                  {unreadCount}
                </span>
              )}
            </button>

            <NotificationsDropdown
              isOpen={notificationOpen}
              totalVisibleItems={totalVisibleItems}
              isUpdateVisible={isUpdateVisible}
              isReleaseVisible={isReleaseVisible}
              updaterStatus={updaterStatus}
              updaterVersion={updaterVersion}
              updaterPercent={updaterPercent}
              updaterError={updaterError}
              adminMessages={adminMessages}
              readAdminMessageIds={readAdminMessageIds}
              latestRelease={latestRelease}
              handleClearAll={handleClearAll}
              handleDownloadUpdate={handleDownloadUpdate}
              handleInstallUpdate={handleInstallUpdate}
              handleRetryUpdate={handleRetryUpdate}
              handleMarkAdminMessageRead={handleMarkAdminMessageRead}
              handleOpenReleaseModal={handleOpenReleaseModal}
            />
          </div>

          <div className="h-6 w-px bg-[#2A2C2C]" />

          {/* User Profile */}
          <div className="flex items-center">
            <div className="text-right mr-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white leading-tight">
                {user?.fullName || 'User'}
              </p>
              <p className="text-xs text-[#868989] capitalize">
                {user?.role?.toLowerCase() === 'owner' ? 'Owner' : 'Reception'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 text-[#868989] hover:text-[#F43F5E] hover:bg-[#202222] rounded-xl transition-colors cursor-pointer"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-5 h-5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>
      <CheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
      <WhatsNewModal
        isOpen={whatsNewOpen}
        onClose={() => setWhatsNewOpen(false)}
        currentVersion={selectedVersion}
      />
    </>
  );
};

export default TopNav;

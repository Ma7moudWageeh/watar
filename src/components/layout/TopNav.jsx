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
    activeNotices,
    isUpdateVisible,
    isReleaseVisible,
    updateDownloaded,
    updateInfo,
    updateProgress,
    latestRelease,
    toggleNotificationDropdown,
    handleClearAll,
    handleDownloadUpdate,
    handleInstallUpdate,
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
      <header className="fixed top-0 right-0 left-64 h-16 bg-[#161717]/90 backdrop-blur-md border-b border-[#2a2c2c] z-10 flex items-center justify-between px-8">
        <div className="flex-1"></div>

        <div className="flex items-center space-x-6">
          {/* Notification Bell Badge — Exclusively System Updates & Releases */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={toggleNotificationDropdown}
              className="relative p-2 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="System Notices & Updates"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#161717] animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            <NotificationsDropdown
              isOpen={notificationOpen}
              activeNotices={activeNotices}
              isUpdateVisible={isUpdateVisible}
              isReleaseVisible={isReleaseVisible}
              updateDownloaded={updateDownloaded}
              updateInfo={updateInfo}
              updateProgress={updateProgress}
              latestRelease={latestRelease}
              handleClearAll={handleClearAll}
              handleDownloadUpdate={handleDownloadUpdate}
              handleInstallUpdate={handleInstallUpdate}
              handleOpenReleaseModal={handleOpenReleaseModal}
            />
          </div>

          <div className="h-6 w-px bg-[#2a2c2c]"></div>

          {/* User Profile */}
          <div className="flex items-center">
            <div className="text-right mr-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-white leading-tight">
                {user?.fullName || 'User'}
              </p>
              <p className="text-xs text-slate-400 capitalize">
                {user?.role?.toLowerCase() === 'owner' ? 'Owner' : 'Reception'}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-500 hover:bg-[#202222] rounded-xl transition-colors cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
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

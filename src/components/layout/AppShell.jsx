import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import WhatsNewModal from '../modals/WhatsNewModal';
import OwnerLicenseBanner from '../OwnerLicenseBanner';
import AdminUrgentBanner from '../AdminUrgentBanner';
import packageJson from '../../../package.json';

export const LAST_SEEN_KEY = 'watar_last_seen_version';

export function resolveWhatsNewStartup(storage, currentAppVersion) {
  const existing = storage.getItem(LAST_SEEN_KEY);
  if (!existing) {
    storage.setItem(LAST_SEEN_KEY, currentAppVersion);
    return false;
  }
  return existing !== currentAppVersion;
}

const AppShell = () => {
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const currentAppVersion = packageJson.version;

  useEffect(() => {
    if (resolveWhatsNewStartup(localStorage, currentAppVersion)) {
      setShowWhatsNew(true);
    }
  }, [currentAppVersion]);

  const handleDismiss = () => {
    localStorage.setItem(LAST_SEEN_KEY, currentAppVersion);
    setShowWhatsNew(false);
  };

  return (
    <div className="min-h-screen bg-[#111111]">
      <Sidebar />
      <TopNav />
      <main className="ms-64 pt-24 pb-8 px-8 min-h-screen">
        <div className="max-w-7xl mx-auto space-y-6">
          <AdminUrgentBanner />
          <OwnerLicenseBanner />
          <Outlet />
        </div>
      </main>
      <WhatsNewModal
        isOpen={showWhatsNew}
        onClose={handleDismiss}
        currentVersion={currentAppVersion}
      />
    </div>
  );
};

export default AppShell;

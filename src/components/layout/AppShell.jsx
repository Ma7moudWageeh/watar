import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import WhatsNewModal from '../modals/WhatsNewModal';
import OwnerLicenseBanner from '../OwnerLicenseBanner';
import packageJson from '../../../package.json';

const LAST_SEEN_KEY = 'watar_last_seen_version';
const LEGACY_LAST_SEEN_KEY = 'alpha_gym_last_seen_version';

const AppShell = () => {
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const currentAppVersion = packageJson.version;

  useEffect(() => {
    const lastSeenVersion = localStorage.getItem(LAST_SEEN_KEY) || localStorage.getItem(LEGACY_LAST_SEEN_KEY);
    if (lastSeenVersion !== currentAppVersion) {
      setShowWhatsNew(true);
    }
  }, [currentAppVersion]);

  const handleDismiss = () => {
    localStorage.setItem(LAST_SEEN_KEY, currentAppVersion);
    localStorage.removeItem(LEGACY_LAST_SEEN_KEY);
    setShowWhatsNew(false);
  };

  return (
    <div className="min-h-screen bg-[#111111]">
      <Sidebar />
      <TopNav />
      <main className="ml-64 pt-24 pb-8 px-8 min-h-screen">
        <div className="max-w-7xl mx-auto space-y-6">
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

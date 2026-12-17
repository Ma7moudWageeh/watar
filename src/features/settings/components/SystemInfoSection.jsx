import React, { useState } from 'react';
import WhatsNewModal from '../../../components/modals/WhatsNewModal';
import packageJson from '../../../../package.json';

export function SystemInfoSection() {
  const [showWhatsNewManual, setShowWhatsNewManual] = useState(false);

  return (
    <>
      <div className="card p-5 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-white">System Information</h4>
          <p className="text-xs text-[#868989] mt-0.5 watar-numeric">
            WATAR Gym Management Software - v{packageJson.version}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowWhatsNewManual(true)}
          className="text-xs text-[#B4B8B8] hover:text-[#CCFF00] underline transition-colors"
        >
          View v{packageJson.version} Release Notes
        </button>
      </div>

      <WhatsNewModal
        isOpen={showWhatsNewManual}
        onClose={() => setShowWhatsNewManual(false)}
        currentVersion={packageJson.version}
      />
    </>
  );
}

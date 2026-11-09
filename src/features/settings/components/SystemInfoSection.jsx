import React, { useState } from 'react';
import WhatsNewModal from '../../../components/modals/WhatsNewModal';
import packageJson from '../../../../package.json';

export function SystemInfoSection() {
  const [showWhatsNewManual, setShowWhatsNewManual] = useState(false);

  return (
    <>
      <div className="card p-5 bg-brand-panel border-[#2a2c2c] flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-slate-200">System Information</h4>
          <p className="text-xs text-slate-400 mt-0.5">Gym Pro Management Software &bull; v{packageJson.version}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowWhatsNewManual(true)}
          className="text-xs text-slate-400 hover:text-slate-200 underline transition-colors"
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

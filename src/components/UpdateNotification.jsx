import React, { useState, useEffect } from 'react';
import { X, Download, RefreshCw, Info } from 'lucide-react';
import { updaterApi } from '../services/api/updaterApi';

export default function UpdateNotification() {
  const [updateState, setUpdateState] = useState('hidden');
  const [updateInfo, setUpdateInfo] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const unsubAvailable = updaterApi.onUpdateAvailable?.((data) => {
      setUpdateInfo(data);
      setUpdateState('available');
    });

    const unsubProgress = updaterApi.onDownloadProgress?.((data) => {
      setUpdateState('downloading');
      setProgress(data.percent || 0);
    });

    const unsubDownloaded = updaterApi.onUpdateDownloaded?.(() => {
      setUpdateState('downloaded');
    });

    const unsubError = updaterApi.onError?.((err) => {
      console.error('Updater Error:', err);
      setUpdateState('hidden');
    });

    return () => {
      if (unsubAvailable) unsubAvailable();
      if (unsubProgress) unsubProgress();
      if (unsubDownloaded) unsubDownloaded();
      if (unsubError) unsubError();
    };
  }, []);

  const handleDownload = () => {
    setUpdateState('downloading');
    setProgress(0);
    updaterApi.download?.();
  };

  const handleInstall = () => {
    updaterApi.quitAndInstall?.();
  };

  const dismiss = () => {
    setUpdateState('hidden');
  };

  if (updateState === 'hidden') return null;

  return (
    <div className="fixed top-6 right-6 z-50 w-96 bg-[#161717] border border-[#2A2C2C] rounded-xl overflow-hidden animate-fade-in">
      <div className="p-4">
        {updateState === 'available' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#202222] border border-[#2A2C2C] flex items-center justify-center">
                  <Info className="w-5 h-5 text-[#CCFF00]" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">New WATAR Update Available</h3>
                  <p className="text-[#868989] text-xs watar-numeric">Version {updateInfo?.version} is ready.</p>
                </div>
              </div>
              <button onClick={dismiss} className="text-[#868989] hover:text-white transition-colors">
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleDownload}
                className="flex-1 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" strokeWidth={2} /> Download Update
              </button>
            </div>
          </div>
        )}

        {updateState === 'downloading' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#202222] border border-[#2A2C2C] flex items-center justify-center">
                <Download className="w-5 h-5 text-[#CCFF00]" strokeWidth={2} />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="text-white font-bold text-sm">Downloading...</h3>
                  <span className="text-[#CCFF00] text-xs font-bold watar-numeric">{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-[#202222] rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-[#CCFF00] h-1.5 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {updateState === 'downloaded' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#10B981]/10 border border-[#10B981]/40 flex items-center justify-center">
                  <RefreshCw className="w-5 h-5 text-[#10B981]" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">Update Downloaded</h3>
                  <p className="text-[#868989] text-xs">Restart WATAR to install.</p>
                </div>
              </div>
              <button onClick={dismiss} className="text-[#868989] hover:text-white transition-colors">
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleInstall}
                className="flex-1 bg-[#10B981] hover:bg-[#059669] text-[#111111] text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className="w-4 h-4" strokeWidth={2} /> Restart and Install Now
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

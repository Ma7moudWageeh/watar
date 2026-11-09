import React from 'react';
import { User, X, Trash2, Camera } from 'lucide-react';

export const PhotoLightboxModal = ({
  isOpen,
  photoUrl,
  photoBroken,
  clientName,
  onClose,
  onDeletePhoto,
  onChangePhoto,
}) => {
  if (!isOpen || !photoUrl || photoBroken) return null;

  return (
    <div
      className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl max-h-[90vh] bg-[#1d1f1f] border border-[#2a2c2c] rounded-2xl shadow-2xl overflow-hidden flex flex-col w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center bg-[#111111]/80">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 font-display">
            <User className="w-4 h-4 text-[#CCFF00]" />
            {clientName} — Profile Photo
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-[#202222] rounded-xl transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Photo Container */}
        <div className="p-6 flex items-center justify-center bg-[#111111] overflow-auto max-h-[70vh]">
          <img
            src={photoUrl}
            alt={clientName}
            className="max-w-full max-h-[65vh] rounded-2xl border border-[#2a2c2c] object-contain shadow-2xl"
          />
        </div>

        {/* Action Bar */}
        <div className="px-6 py-4 border-t border-[#2a2c2c] bg-[#111111]/80 flex justify-between items-center">
          <button
            type="button"
            onClick={onDeletePhoto}
            className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/30 rounded-xl transition-colors font-bold text-xs uppercase tracking-wider"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Photo</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onChangePhoto}
              className="flex items-center gap-2 px-4 py-2 bg-[#202222] hover:bg-[#2a2c2c] text-[#CCFF00] hover:text-[#b8e600] rounded-xl transition-colors font-bold text-xs uppercase tracking-wider border border-[#2a2c2c]"
            >
              <Camera className="w-4 h-4" />
              <span>Change Photo</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#202222] hover:bg-slate-700 text-white rounded-xl transition-colors font-bold text-xs uppercase tracking-wider border border-[#2a2c2c]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhotoLightboxModal;

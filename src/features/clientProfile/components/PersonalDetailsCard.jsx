import React from 'react';
import {
  Phone, Calendar, Scale, MapPin, Activity, Heart,
  FileText, Camera
} from 'lucide-react';
import { formatDateDDMMYYYY, isBirthdayToday, getAvatarGlowClass } from '../../../utils/dateFormat';
import { calcAge, getInitials } from '../utils/profileCalculations';
import { StatusBadge } from './StatusBadge';
import { WhatsAppContextualButtons } from '../../../components/common/WhatsAppButton';

export const PersonalDetailsCard = ({
  client,
  activeSub,
  profileStatus,
  photoUrl,
  photoBroken,
  photoUploading,
  fileInputRef,
  onPhotoClick,
  onFileSelected,
  setPhotoBroken,
}) => {
  const age = calcAge(client.date_of_birth);

  return (
    <div className="lg:col-span-1 space-y-4">
      {/* Profile Card & Photo */}
      <div className="card p-6 flex flex-col items-center text-center space-y-4">
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileSelected}
          accept="image/png, image/jpeg, image/webp"
          className="hidden"
        />

        {/* Enlarged Avatar Container */}
        <div className="relative group">
          <div
            className={`w-32 h-32 rounded-2xl bg-[#111111] shadow-lg flex items-center justify-center relative overflow-hidden cursor-pointer transition-all duration-300 hover:scale-[1.02] ${getAvatarGlowClass(client)}`}
            onClick={onPhotoClick}
            title={photoUrl && !photoBroken ? 'Click to view full-screen preview' : 'Click to upload photo'}
          >
            {photoUrl && !photoBroken ? (
              <img
                src={photoUrl}
                alt={client.name}
                className="w-full h-full object-cover rounded-2xl"
                onError={() => setPhotoBroken(true)}
              />
            ) : (
              <div className="w-full h-full rounded-2xl bg-[#111111] flex items-center justify-center avatar-initials-fallback">
                <span className="text-3xl font-black text-[#CCFF00] uppercase font-display tracking-wider">
                  {getInitials(client.name)}
                </span>
              </div>
            )}

            {/* Camera Overlay on Hover */}
            <div className="absolute inset-0 bg-[#111111]/75 backdrop-blur-[2px] flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity p-2 text-center">
              {photoUploading ? (
                <div className="w-6 h-6 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Camera className="w-6 h-6 text-[#CCFF00] mb-1" />
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">
                    {photoUrl && !photoBroken ? 'View Preview' : 'Upload Photo'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-black font-display text-white uppercase tracking-wider flex items-center justify-center gap-2">
            <span>{client.name}</span>
          </h2>
          <p className="text-slate-400 font-mono text-xs mt-0.5">{client.client_code}</p>
        </div>
        {profileStatus ? <StatusBadge status={profileStatus} /> : <StatusBadge status={null} />}
        {isBirthdayToday(client.date_of_birth) && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-400/10 border border-yellow-400/30 rounded-full animate-pulse">
            <span className="text-base leading-none">🎉</span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-yellow-400">
              Celebrating Birthday Today
            </span>
          </div>
        )}
        <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">
          {photoUrl && !photoBroken ? 'Click image to expand preview' : 'Click container to select photo'}
        </p>
        {profileStatus === 'PENDING' && (
          <div className="w-full mt-2 p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-left">
            <p className="text-[10px] font-bold uppercase tracking-widest text-purple-400 mb-1">Pending Activation</p>
            <p className="text-xs text-purple-200">Subscription starts automatically on member's first gym check-in.</p>
          </div>
        )}
        {(profileStatus === 'FROZEN' || profileStatus === 'frozen') && (activeSub?.freeze_reason || client.freeze_reason) && (
          <div className="w-full mt-2 p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-left">
            <p className="text-[10px] font-bold uppercase tracking-widest text-sky-400 mb-1">Freeze Reason</p>
            <p className="text-sm text-sky-100">{activeSub?.freeze_reason || client.freeze_reason}</p>
            {activeSub?.freeze_mode === 'timed' && activeSub?.freeze_end_date && (
              <p className="text-xs text-sky-300/80 mt-1">Auto-unfreeze: {formatDateDDMMYYYY(activeSub.freeze_end_date)}</p>
            )}
            {activeSub?.freeze_mode === 'indefinite' && (
              <p className="text-xs text-sky-300/80 mt-1">Indefinite — manual unfreeze required</p>
            )}
          </div>
        )}
      </div>

      {/* Personal Details */}
      <div className="card p-5 space-y-3">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Personal Details</h3>
        {[
          { icon: <Phone className="w-4 h-4" />, label: 'Phone', value: client.phone, isPhone: true },
          { icon: <Calendar className="w-4 h-4" />, label: 'Date of Birth', value: client.date_of_birth ? `${formatDateDDMMYYYY(client.date_of_birth)}${age ? ` (${age}y)` : ''}` : null },
          { icon: <MapPin className="w-4 h-4" />, label: 'Area', value: client.area },
          { icon: <Scale className="w-4 h-4" />, label: 'Weight', value: client.weight_kg ? `${client.weight_kg} kg` : null },
          { icon: <Activity className="w-4 h-4" />, label: 'Height', value: client.height_cm ? `${client.height_cm} cm` : null },
          { icon: <Activity className="w-4 h-4" />, label: 'Other Sports', value: client.other_sports },
        ].map(({ icon, label, value, isPhone }) => value ? (
          <div key={label} className="flex items-start gap-3 text-sm">
            <span className="text-slate-500 mt-0.5 flex-shrink-0">{icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-slate-400 text-xs">{label}</p>
              <div className="flex items-center gap-2">
                <p className="text-white font-medium">{value}</p>
                {isPhone && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <WhatsAppContextualButtons client={client} size="sm" />
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null)}
      </div>

      {/* Medical Info */}
      {(client.injuries || client.has_conditions || client.medical_details) && (
        <div className="card p-5 space-y-3 border-red-500/20">
          <h3 className="text-xs font-semibold text-red-400 uppercase tracking-wider flex items-center gap-2">
            <Heart className="w-4 h-4" /> Medical Info
          </h3>
          {client.injuries && (
            <div className="text-sm">
              <p className="text-slate-400 text-xs mb-0.5">Injuries</p>
              <p className="text-white">{client.injuries}</p>
            </div>
          )}
          {client.has_conditions && (
            <div className="text-sm">
              <p className="text-slate-400 text-xs mb-0.5">Medical Conditions</p>
              <p className="text-white">{client.medical_details || 'Yes (no details provided)'}</p>
            </div>
          )}
        </div>
      )}

      {/* Notes */}
      {client.notes && (
        <div className="card p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4" /> Notes
          </h3>
          <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">{client.notes}</p>
        </div>
      )}
    </div>
  );
};

export default PersonalDetailsCard;

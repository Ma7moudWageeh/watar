import React from 'react';
import { Phone, Calendar, Scale, MapPin, Activity, Heart, FileText, Camera } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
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
  const { t } = useLanguage();
  const age = calcAge(client.date_of_birth);

  return (
    <div className="lg:col-span-1 space-y-4">
      {/* Profile Card & Photo */}
      <div className="card p-6 flex flex-col items-center text-center space-y-4">
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileSelected}
          accept="image/png, image/jpeg, image/webp"
          className="hidden"
        />

        <div className="relative group">
          <div
            className={`w-32 h-32 rounded-2xl bg-[#111111] flex items-center justify-center relative overflow-hidden cursor-pointer transition-all duration-300 hover:scale-[1.02] ${getAvatarGlowClass(client)}`}
            onClick={onPhotoClick}
            title={photoUrl && !photoBroken ? t('clients.profile.titleExpandPreview') : t('clients.profile.titleUploadPhoto')}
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

            <div className="absolute inset-0 bg-[#111111]/75 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity p-2 text-center">
              {photoUploading ? (
                <div className="w-6 h-6 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Camera className="w-6 h-6 text-[#CCFF00] mb-1" />
                  <span className="text-[10px] font-bold text-white uppercase tracking-wider">
                    {photoUrl && !photoBroken ? t('clients.profile.viewPreview') : t('clients.profile.uploadPhoto')}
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
          <p className="text-slate-400 font-mono text-xs mt-0.5 watar-numeric" dir="ltr">
            {client.client_code}
          </p>
        </div>
        {profileStatus ? <StatusBadge status={profileStatus} /> : <StatusBadge status={null} />}
        {isBirthdayToday(client.date_of_birth) && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-400/10 border border-yellow-400/30 rounded-full animate-pulse">
            <span className="text-[10px] font-bold uppercase tracking-widest text-yellow-400">
              {t('clients.profile.celebratingBirthday')}
            </span>
          </div>
        )}
        <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">
          {photoUrl && !photoBroken ? t('clients.profile.clickExpandPreview') : t('clients.profile.clickSelectPhoto')}
        </p>
        {profileStatus === 'PENDING' && (
          <div className="w-full mt-2 p-3 rounded-xl bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-start">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#CCFF00] mb-1">
              {t('clients.profile.pendingActivation')}
            </p>
            <p className="text-xs text-purple-200">{t('clients.profile.pendingActivationDesc')}</p>
          </div>
        )}
        {(profileStatus === 'FROZEN' || profileStatus === 'frozen') && (activeSub?.freeze_reason || client.freeze_reason) && (
          <div className="w-full mt-2 p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-start">
            <p className="text-[10px] font-bold uppercase tracking-widest text-sky-400 mb-1">
              {t('clients.profile.freezeReason')}
            </p>
            <p className="text-sm text-sky-100">{activeSub?.freeze_reason || client.freeze_reason}</p>
            {activeSub?.freeze_mode === 'timed' && activeSub?.freeze_end_date && (
              <p className="text-xs text-sky-300/80 mt-1 watar-numeric">
                {t('clients.profile.autoUnfreeze', { date: formatDateDDMMYYYY(activeSub.freeze_end_date) })}
              </p>
            )}
            {activeSub?.freeze_mode === 'indefinite' && (
              <p className="text-xs text-sky-300/80 mt-1">{t('clients.profile.indefiniteUnfreeze')}</p>
            )}
          </div>
        )}
      </div>

      {/* Personal Details */}
      <div className="card p-5 space-y-3">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          {t('clients.profile.personalDetails')}
        </h3>
        {[
          { icon: <Phone className="w-4 h-4" />, label: t('clients.profile.phone'), value: client.phone, isPhone: true, ltr: true },
          { icon: <Calendar className="w-4 h-4" />, label: t('clients.profile.dob'), value: client.date_of_birth ? `${formatDateDDMMYYYY(client.date_of_birth)}${age ? ` (${age} ${t('common.units.yearsShort')})` : ''}` : null, ltr: true },
          { icon: <MapPin className="w-4 h-4" />, label: t('clients.profile.area'), value: client.area },
          { icon: <Scale className="w-4 h-4" />, label: t('clients.profile.weight'), value: client.weight_kg ? `${client.weight_kg} ${t('common.units.kg')}` : null },
          { icon: <Activity className="w-4 h-4" />, label: t('clients.profile.height'), value: client.height_cm ? `${client.height_cm} ${t('common.units.cm')}` : null },
          { icon: <Activity className="w-4 h-4" />, label: t('clients.profile.otherSports'), value: client.other_sports },
        ].map(({ icon, label, value, isPhone, ltr }) => value ? (
          <div key={label} className="flex items-start gap-3 text-sm">
            <span className="text-slate-500 mt-0.5 flex-shrink-0">{icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-slate-400 text-xs">{label}</p>
              <div className="flex items-center gap-2">
                <p className="text-white font-medium watar-numeric" dir={ltr ? 'ltr' : undefined}>{value}</p>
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
            <Heart className="w-4 h-4" /> {t('clients.profile.medicalInfo')}
          </h3>
          {client.injuries && (
            <div className="text-sm">
              <p className="text-slate-400 text-xs mb-0.5">{t('clients.profile.injuries')}</p>
              <p className="text-white">{client.injuries}</p>
            </div>
          )}
          {client.has_conditions && (
            <div className="text-sm">
              <p className="text-slate-400 text-xs mb-0.5">{t('clients.profile.medicalConditions')}</p>
              <p className="text-white">{client.medical_details || t('clients.profile.yesNoDetails')}</p>
            </div>
          )}
        </div>
      )}

      {/* Notes */}
      {client.notes && (
        <div className="card p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4" /> {t('clients.profile.notes')}
          </h3>
          <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">{client.notes}</p>
        </div>
      )}
    </div>
  );
};

export default PersonalDetailsCard;

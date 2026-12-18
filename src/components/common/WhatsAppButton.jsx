import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { openClientWhatsApp } from '../../utils/whatsapp';
import {
  getClientEffectiveStatus,
  calculateDaysRemaining,
  isNewClientToday,
  isClientBirthdayToday,
} from '../../utils/dateFormat';

const ICON_SIZE = { sm: 'w-3.5 h-3.5', md: 'w-4 h-4' };
const PAD = { sm: 'p-1', md: 'p-1.5' };

const CONTEXT_STYLES = {
  WELCOME: 'text-white bg-white/10 border border-white/40 hover:border-white hover:bg-white/20',
  BIRTHDAY: 'text-[#FACC15] bg-[#FACC15]/10 border border-[#FACC15]/40 hover:border-[#FACC15] hover:bg-[#FACC15]/20',
  EXPIRING: 'text-[#F97316] bg-[#F97316]/10 border border-[#F97316]/40 hover:border-[#F97316] hover:bg-[#F97316]/20',
  EXPIRED: 'text-[#F43F5E] bg-[#F43F5E]/10 border border-[#F43F5E]/40 hover:border-[#F43F5E] hover:bg-[#F43F5E]/20',
  DEFAULT: 'text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/40 hover:border-[#10B981] hover:bg-[#10B981]/20',
  DEFAULT_DISABLED: 'text-[#6b6e6e] border border-[#2A2C2C] opacity-40 cursor-not-allowed',
};

const CONTEXT_KEYS = {
  WELCOME: 'common.whatsapp.welcome',
  BIRTHDAY: 'common.whatsapp.birthday',
  EXPIRING: 'common.whatsapp.expiring',
  EXPIRED: 'common.whatsapp.expired',
  DEFAULT: 'common.whatsapp.default',
  DEFAULT_NO_PHONE: 'common.whatsapp.noPhone',
};

export function WhatsAppSingleButton({
  client,
  context = 'DEFAULT',
  size = 'md',
  stopPropagation = true,
  disabled: forceDisabled = false,
  className = '',
}) {
  const { t } = useLanguage();
  const hasPhone = !!client?.phone;
  const isDisabled = forceDisabled || !hasPhone;
  const ctx = String(context).toUpperCase();
  const styleKey = isDisabled && ctx === 'DEFAULT' ? 'DEFAULT_DISABLED' : ctx;
  const baseStyle = CONTEXT_STYLES[styleKey] ?? CONTEXT_STYLES.DEFAULT;
  const titleKey = isDisabled && ctx === 'DEFAULT'
    ? CONTEXT_KEYS.DEFAULT_NO_PHONE
    : CONTEXT_KEYS[ctx] ?? CONTEXT_KEYS.DEFAULT;

  return (
    <button
      disabled={isDisabled}
      title={t(titleKey)}
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
        if (isDisabled) return;
        openClientWhatsApp({ client, contextOverride: ctx });
      }}
      className={`${PAD[size]} rounded-lg border transition-colors ${baseStyle} ${isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      <MessageCircle className={ICON_SIZE[size]} strokeWidth={2} />
    </button>
  );
}

export function WhatsAppContextualButtons({ client, size = 'md', stopPropagation = true }) {
  const { t } = useLanguage();
  if (!client) return null;

  const status = getClientEffectiveStatus(client);
  const endDate = client.end_date || client.subscription_end || client.latest_end_date || client.activeSubscription?.end_date;
  const daysRemaining = calculateDaysRemaining(endDate);

  const isBirthday = isClientBirthdayToday(client);
  const isExpired = status === 'EXPIRED';
  const isExpiring = status === 'ACTIVE' && daysRemaining === 1;
  const isNew = isNewClientToday(client);

  const handleClick = (ctx) => (e) => {
    if (stopPropagation) e.stopPropagation();
    openClientWhatsApp({ client, contextOverride: ctx });
  };

  return (
    <>
      {isNew && client.phone && (
        <button onClick={handleClick('WELCOME')} title={t(CONTEXT_KEYS.WELCOME)}
          className={`${PAD[size]} rounded-lg border transition-colors cursor-pointer ${CONTEXT_STYLES.WELCOME}`}>
          <MessageCircle className={ICON_SIZE[size]} strokeWidth={2} />
        </button>
      )}
      {isBirthday && client.phone && (
        <button onClick={handleClick('BIRTHDAY')} title={t(CONTEXT_KEYS.BIRTHDAY)}
          className={`${PAD[size]} rounded-lg border transition-colors cursor-pointer ${CONTEXT_STYLES.BIRTHDAY}`}>
          <MessageCircle className={ICON_SIZE[size]} strokeWidth={2} />
        </button>
      )}
      {isExpiring && client.phone && (
        <button onClick={handleClick('EXPIRING')} title={t(CONTEXT_KEYS.EXPIRING)}
          className={`${PAD[size]} rounded-lg border transition-colors cursor-pointer ${CONTEXT_STYLES.EXPIRING}`}>
          <MessageCircle className={ICON_SIZE[size]} strokeWidth={2} />
        </button>
      )}
      {isExpired && client.phone && (
        <button onClick={handleClick('EXPIRED')} title={t(CONTEXT_KEYS.EXPIRED)}
          className={`${PAD[size]} rounded-lg border transition-colors cursor-pointer ${CONTEXT_STYLES.EXPIRED}`}>
          <MessageCircle className={ICON_SIZE[size]} strokeWidth={2} />
        </button>
      )}
      <button
        disabled={!client.phone}
        onClick={client.phone ? handleClick('DEFAULT') : undefined}
        title={t(client.phone ? CONTEXT_KEYS.DEFAULT : CONTEXT_KEYS.DEFAULT_NO_PHONE)}
        className={`${PAD[size]} rounded-lg border transition-colors ${client.phone ? `cursor-pointer ${CONTEXT_STYLES.DEFAULT}` : CONTEXT_STYLES.DEFAULT_DISABLED}`}>
        <MessageCircle className={ICON_SIZE[size]} strokeWidth={2} />
      </button>
    </>
  );
}

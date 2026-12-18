import React from 'react';
import { BellRing, X } from 'lucide-react';
import { useAdminMessages } from '../context/AdminMessagesContext';
import { useLanguage } from '../context/LanguageContext';

function hasArabic(text) {
  return /[\u0600-\u06FF]/.test(String(text || ''));
}

export function AdminUrgentBanner() {
  const { urgentBannerMessage, dismissBanner } = useAdminMessages();
  const { t } = useLanguage();

  if (!urgentBannerMessage) {
    return null;
  }

  const arabic = hasArabic(urgentBannerMessage.title) || hasArabic(urgentBannerMessage.body);

  return (
    <div
      role="status"
      data-testid="admin-urgent-banner"
      data-message-id={urgentBannerMessage.id}
      className="rounded-xl border border-[#CCFF00]/45 bg-[#202222] px-4 py-3 flex items-start justify-between gap-4 border-s-[3px] border-s-[#CCFF00]"
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <BellRing className="w-4 h-4 text-[#CCFF00] mt-0.5 shrink-0" strokeWidth={2} />
        <div className={`min-w-0 flex-1 ${arabic ? 'font-arabic' : ''}`} dir="auto">
          {urgentBannerMessage.title && (
            <p className="text-sm font-bold text-white leading-snug">
              {urgentBannerMessage.title}
            </p>
          )}
          <p className="text-xs text-[#B4B8B8] leading-relaxed whitespace-pre-wrap mt-0.5">
            {urgentBannerMessage.body}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => dismissBanner(urgentBannerMessage.id)}
        aria-label={t('common.notifications.dismissUrgentAria')}
        className="p-1.5 rounded-lg border border-[#2A2C2C] text-[#B4B8B8] hover:text-white hover:border-[#868989] transition-colors shrink-0 cursor-pointer"
      >
        <X className="w-4 h-4" strokeWidth={2} />
      </button>
    </div>
  );
}

export default AdminUrgentBanner;

import React from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { openClientWhatsApp } from '../../../utils/whatsapp';

export function ClientWelcomeBanner({ client, onDismiss = () => {} }) {
  const { t } = useLanguage();
  if (!client) return null;

  const isExpired = client.status === 'EXPIRED';

  return (
    <div className={`flex items-center justify-between p-4 border rounded-xl text-sm ${
      isExpired
        ? 'bg-rose-500/10 border-rose-500/30'
        : 'bg-emerald-500/10 border-emerald-500/30'
    }`}>
      <div className={`flex items-center gap-2 ${isExpired ? 'text-rose-400' : 'text-emerald-400'}`}>
        <MessageCircle className="w-4 h-4 flex-shrink-0" />
        <span>{t('clients.welcomeBanner.addedSuccess', { name: client.name })}</span>
      </div>
      <div className="flex items-center gap-2">
        {client.phone && (
          <button
            onClick={() => openClientWhatsApp({
              client,
              contextOverride: isExpired ? 'EXPIRED' : 'WELCOME',
            })}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-white text-xs font-bold rounded-lg transition-colors ${
              isExpired
                ? 'bg-rose-500 hover:bg-rose-600'
                : 'bg-[#25D366] hover:bg-[#1da854]'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {isExpired
              ? t('clients.welcomeBanner.sendExpiredBtn')
              : t('clients.welcomeBanner.sendWelcomeWaBtn')}
          </button>
        )}
        <button
          onClick={onDismiss}
          className="p-1 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default ClientWelcomeBanner;

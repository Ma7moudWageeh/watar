import React, { useContext, useEffect, useState, useCallback } from 'react';
import { AlertTriangle, Clock, X } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { licenseApi } from '../services/api';

function isRenderableBanner(banner) {
  return Boolean(
    banner &&
    typeof banner === 'object' &&
    (banner.type === 'expiring_soon' || banner.type === 'grace_period')
  );
}

export function OwnerLicenseBanner() {
  const auth = useContext(AuthContext);
  const { t } = useLanguage();
  const role = auth?.user?.role?.toLowerCase() || '';
  const isOwner = role === 'owner';

  const [banner, setBanner] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  const loadBanner = useCallback(async () => {
    if (!isOwner) {
      setBanner(null);
      return;
    }
    try {
      if (!licenseApi || typeof licenseApi.getOwnerBanner !== 'function') {
        setBanner(null);
        return;
      }
      const res = await licenseApi.getOwnerBanner('owner');
      setBanner(isRenderableBanner(res) ? res : null);
    } catch {
      setBanner(null);
    }
  }, [isOwner]);

  useEffect(() => {
    if (!isOwner) {
      setBanner(null);
      return undefined;
    }

    let active = true;
    loadBanner();

    const unsubscribe = typeof licenseApi?.onStatusChanged === 'function'
      ? licenseApi.onStatusChanged((nextStatus) => {
          if (!active) return;
          if (isRenderableBanner(nextStatus?.ownerBanner)) {
            setBanner(nextStatus.ownerBanner);
          } else {
            loadBanner();
          }
        })
      : null;

    return () => {
      active = false;
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [isOwner, loadBanner]);

  if (!isOwner || !isRenderableBanner(banner)) {
    return null;
  }

  if (banner.type === 'expiring_soon' && dismissed) {
    return null;
  }

  const isGrace = banner.type === 'grace_period';
  const days = isGrace ? banner.graceDaysRemaining : banner.daysRemaining;
  const unit = days === 1 ? t('auth.licenseBanner.daySingular') : t('auth.licenseBanner.dayPlural');

  return (
    <div
      role="status"
      data-banner-type={banner.type}
      className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-4 ${
        isGrace
          ? 'bg-[#F43F5E]/10 border-[#F43F5E]/40 text-white'
          : 'bg-[#F97316]/10 border-[#F97316]/40 text-white'
      }`}
    >
      <div className="flex items-center gap-3 text-sm">
        {isGrace ? (
          <AlertTriangle className="w-4 h-4 text-[#F43F5E] shrink-0" strokeWidth={2} />
        ) : (
          <Clock className="w-4 h-4 text-[#F97316] shrink-0" strokeWidth={2} />
        )}
        <p className="font-medium">
          {isGrace ? (
            <>
              {t('auth.licenseBanner.graceTitle')}:{' '}
              <span className="font-bold text-[#F43F5E] watar-numeric">
                {t('auth.licenseBanner.graceRemaining', { days, unit })}
              </span>
            </>
          ) : (
            <>
              {t('auth.licenseBanner.expiringTitle')}:{' '}
              <span className="font-bold text-[#F97316] watar-numeric">
                {t('auth.licenseBanner.expiringRemaining', { days, unit })}
              </span>
            </>
          )}
        </p>
      </div>

      {!isGrace && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t('auth.licenseBanner.dismissAria')}
          className="p-1 rounded-lg hover:bg-[#F97316]/20 text-[#F97316] transition-colors"
        >
          <X className="w-4 h-4" strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

export default OwnerLicenseBanner;

import React from 'react';
import { Award } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { localizePackageName } from '../../../utils/localizePackageName';

export function PackagePerformanceCard({ metrics }) {
  const { t, lang } = useLanguage();

  return (
    <div className="card p-6 bg-brand-panel border-[#2a2c2c]">
      <h3 className="text-lg font-black font-display uppercase tracking-wider text-white mb-4 flex items-center">
        <Award className="w-5 h-5 me-2 text-brand-accent" /> {t('reports.packages.title')}
      </h3>

      {metrics?.packageStats ? (
        <div className="space-y-3">
          {metrics.packageStats.map((pkg, idx) => (
            <div
              key={idx}
              className="bg-[#111111]/60 p-3.5 rounded border border-[#2a2c2c] flex items-center justify-between"
            >
              <div>
                <span className="font-semibold text-white text-sm">{localizePackageName(pkg.title, lang)}</span>
                <p className="text-xs text-slate-400 mt-0.5 watar-numeric">
                  {t('reports.packages.soldCount', { count: pkg.sales_count })}
                </p>
              </div>
              <div className="text-end">
                <span className="font-extrabold text-brand-success text-sm watar-numeric">
                  {pkg.total_revenue.toFixed(2)} {t('common.currency')}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-slate-400 text-sm">{t('reports.packages.loading')}</div>
      )}
    </div>
  );
}

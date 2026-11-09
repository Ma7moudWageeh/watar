import React from 'react';
import { Award } from 'lucide-react';

export function PackagePerformanceCard({ metrics }) {
  return (
    <div className="card p-6 bg-brand-panel border-[#2a2c2c]">
      <h3 className="text-lg font-black font-display uppercase tracking-wider text-white mb-4 flex items-center">
        <Award className="w-5 h-5 mr-2 text-brand-accent" /> Package Performance & Sales
      </h3>

      {metrics?.packageStats ? (
        <div className="space-y-3">
          {metrics.packageStats.map((pkg, idx) => (
            <div
              key={idx}
              className="bg-[#111111]/60 p-3.5 rounded border border-[#2a2c2c] flex items-center justify-between"
            >
              <div>
                <span className="font-semibold text-white text-sm">{pkg.title}</span>
                <p className="text-xs text-slate-400 mt-0.5">{pkg.sales_count} subscriptions sold</p>
              </div>
              <div className="text-right">
                <span className="font-extrabold text-brand-success text-sm">
                  {pkg.total_revenue.toFixed(2)} EGP
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-slate-400 text-sm">Loading package performance...</div>
      )}
    </div>
  );
}

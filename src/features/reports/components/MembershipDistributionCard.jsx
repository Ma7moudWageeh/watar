import React from 'react';
import { PieChart } from 'lucide-react';

export function MembershipDistributionCard({ distribution }) {
  return (
    <div className="card p-6 bg-brand-panel border-[#2a2c2c]">
      <h3 className="text-lg font-black font-display uppercase tracking-wider text-white mb-4 flex items-center">
        <PieChart className="w-5 h-5 mr-2 text-brand-info" /> Membership Distribution
      </h3>

      {distribution ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#111111]/60 p-4 rounded border border-[#2a2c2c]">
              <span className="text-xs text-slate-400 block font-medium">Active Members</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black font-display uppercase tracking-wider text-brand-success">
                  {distribution.active.count}
                </span>
                <span className="text-xs font-semibold text-brand-success bg-brand-success/10 px-2 py-0.5 rounded-full">
                  {distribution.active.percentage}%
                </span>
              </div>
            </div>

            <div className="bg-[#111111]/60 p-4 rounded border border-[#2a2c2c]">
              <span className="text-xs text-slate-400 block font-medium">Frozen Members</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black font-display uppercase tracking-wider text-brand-info">
                  {distribution.frozen.count}
                </span>
                <span className="text-xs font-semibold text-brand-info bg-brand-info/10 px-2 py-0.5 rounded-full">
                  {distribution.frozen.percentage}%
                </span>
              </div>
            </div>

            <div className="bg-[#111111]/60 p-4 rounded border border-[#2a2c2c]">
              <span className="text-xs text-slate-400 block font-medium">Expired Members</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black font-display uppercase tracking-wider text-brand-danger">
                  {distribution.expired.count}
                </span>
                <span className="text-xs font-semibold text-brand-danger bg-brand-danger/10 px-2 py-0.5 rounded-full">
                  {distribution.expired.percentage}%
                </span>
              </div>
            </div>

            <div className="bg-[#111111]/60 p-4 rounded border border-[#2a2c2c]">
              <span className="text-xs text-slate-400 block font-medium">Total Registered</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black font-display uppercase tracking-wider text-white">
                  {distribution.totalClients}
                </span>
                <span className="text-xs text-slate-500">100%</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-slate-400 text-sm">Loading distribution...</div>
      )}
    </div>
  );
}

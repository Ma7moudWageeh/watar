import React from 'react';
import { PieChart } from 'lucide-react';

export function MembershipDistributionCard({ distribution }) {
  return (
    <div className="card p-6">
      <h3 className="text-lg font-bold uppercase tracking-wider text-white mb-4 flex items-center">
        <PieChart className="w-5 h-5 mr-2 text-[#38BDF8]" strokeWidth={2} /> Membership Distribution
      </h3>

      {distribution ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#202222] p-4 rounded-xl border border-[#2A2C2C]">
              <span className="text-xs text-[#868989] block font-medium">Active Members</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-extrabold text-[#10B981] watar-numeric">
                  {distribution.active.count}
                </span>
                <span className="text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-2 py-0.5 rounded-full watar-numeric">
                  {distribution.active.percentage}%
                </span>
              </div>
            </div>

            <div className="bg-[#202222] p-4 rounded-xl border border-[#2A2C2C]">
              <span className="text-xs text-[#868989] block font-medium">Frozen Members</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-extrabold text-[#38BDF8] watar-numeric">
                  {distribution.frozen.count}
                </span>
                <span className="text-xs font-semibold text-[#38BDF8] bg-[#38BDF8]/10 px-2 py-0.5 rounded-full watar-numeric">
                  {distribution.frozen.percentage}%
                </span>
              </div>
            </div>

            <div className="bg-[#202222] p-4 rounded-xl border border-[#2A2C2C]">
              <span className="text-xs text-[#868989] block font-medium">Expired Members</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-extrabold text-[#F43F5E] watar-numeric">
                  {distribution.expired.count}
                </span>
                <span className="text-xs font-semibold text-[#F43F5E] bg-[#F43F5E]/10 px-2 py-0.5 rounded-full watar-numeric">
                  {distribution.expired.percentage}%
                </span>
              </div>
            </div>

            <div className="bg-[#202222] p-4 rounded-xl border border-[#2A2C2C]">
              <span className="text-xs text-[#868989] block font-medium">Total Registered</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-extrabold text-white watar-numeric">
                  {distribution.totalClients}
                </span>
                <span className="text-xs text-[#868989] watar-numeric">100%</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-[#868989] text-sm">Loading distribution...</div>
      )}
    </div>
  );
}

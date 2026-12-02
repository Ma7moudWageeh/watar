import React from 'react';
import { Plus, Trash2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatDateDDMMYYYY } from '../../../utils/dateFormat';
import { WeightTrendChart } from '../../../components/WeightTrendChart';

export const BodyProgressCard = ({
  bodyProgress = [],
  onOpenWeightModal,
  onDeleteEntry,
}) => {
  const entries = Array.isArray(bodyProgress) ? bodyProgress : [];

  return (
    <div className="space-y-4">
      <WeightTrendChart entries={entries} />
      <div className="flex justify-end">
        <button
          onClick={onOpenWeightModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#CCFF00] text-black font-black uppercase tracking-wider hover:bg-[#b8e600] text-black rounded-xl text-sm font-semibold shadow-lg shadow-[#CCFF00]/20 transition-colors"
        >
          <Plus className="w-4 h-4" /> Log Weight
        </button>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="bg-[#202222]/60 text-slate-400 text-xs uppercase tracking-wider">
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3 font-medium">Weight</th>
              <th className="px-5 py-3 font-medium">Change</th>
              <th className="px-5 py-3 font-medium">Notes</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {entries.length > 0 ? (
              entries.map((log, idx) => {
                const prev = entries[idx + 1];
                const currW = Number(log?.weight_kg);
                const prevW = prev ? Number(prev?.weight_kg) : NaN;
                const diff = Number.isFinite(currW) && Number.isFinite(prevW)
                  ? (currW - prevW).toFixed(1)
                  : null;
                return (
                  <tr key={log.id} className="hover:bg-[#202222]/20 transition-colors">
                    <td className="px-5 py-3.5 text-slate-300 font-mono text-xs">{formatDateDDMMYYYY(log.logged_at)}</td>
                    <td className="px-5 py-3.5 font-bold text-white">{log.weight_kg} kg</td>
                    <td className="px-5 py-3.5">
                      {diff !== null ? (
                        parseFloat(diff) > 0 ? (
                          <span className="text-red-400 flex items-center gap-1">
                            <TrendingUp className="w-3.5 h-3.5" />+{diff}
                          </span>
                        ) : parseFloat(diff) < 0 ? (
                          <span className="text-[#CCFF00] flex items-center gap-1">
                            <TrendingDown className="w-3.5 h-3.5" />{diff}
                          </span>
                        ) : (
                          <span className="text-slate-500 flex items-center gap-1">
                            <Minus className="w-3.5 h-3.5" />0.0
                          </span>
                        )
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400 max-w-[160px] truncate">{log.notes || '—'}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => onDeleteEntry(log.id)}
                        className="text-slate-600 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                  No weight entries recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BodyProgressCard;

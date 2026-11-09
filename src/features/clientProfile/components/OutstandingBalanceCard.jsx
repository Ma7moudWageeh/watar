import React from 'react';

export const OutstandingBalanceCard = ({ remainingDebt, onSettleBalance }) => {
  if (Number(remainingDebt) <= 0) return null;

  return (
    <div className="flex items-center justify-between p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-4">
      <div className="flex items-center gap-3">
        <span className="text-2xl">💰</span>
        <div>
          <h4 className="font-bold text-sm">Outstanding Client Balance</h4>
          <p className="text-xs text-amber-400/80">
            Total Due: <span className="font-bold text-base text-amber-300">{remainingDebt} EGP</span>
          </p>
        </div>
      </div>
      <button
        onClick={onSettleBalance}
        className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors shadow-sm cursor-pointer"
      >
        Settle Balance
      </button>
    </div>
  );
};

export default OutstandingBalanceCard;

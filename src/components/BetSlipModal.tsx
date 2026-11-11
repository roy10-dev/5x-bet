import React, { useState, useEffect } from 'react';
import { X, AlertCircle, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { BetCategory, BetTarget, getMultiplier } from '../game/rules';
import { sounds } from '../utils/audio';

interface BetSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: BetCategory | null;
  target: BetTarget | null;
  walletBalance: number;
  initialMultiplier?: number;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onConfirmBet: (category: BetCategory, target: BetTarget, totalAmount: number, multiplier: number) => void;
  onOpenDeposit: () => void;
}

export const BetSlipModal: React.FC<BetSlipModalProps> = ({
  isOpen,
  onClose,
  category,
  target,
  walletBalance,
  initialMultiplier = 1,
  isAuthenticated,
  onRequireAuth,
  onConfirmBet,
  onOpenDeposit,
}) => {
  const [baseAmount, setBaseAmount] = useState<number>(10);
  const [quantity, setQuantity] = useState<number>(1);
  const [multiplierVal, setMultiplierVal] = useState<number>(initialMultiplier);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialMultiplier) {
      setMultiplierVal(initialMultiplier);
    }
  }, [initialMultiplier]);

  if (!isOpen || !category || target === null || target === undefined) return null;

  const payoutMultiplier = getMultiplier(category, target);
  const totalBetAmount = baseAmount * quantity * multiplierVal;
  const potentialPayout = totalBetAmount * payoutMultiplier;
  const hasEnoughBalance = walletBalance >= totalBetAmount;

  const handleConfirm = () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    if (!hasEnoughBalance) {
      setErrorMsg('Insufficient balance. Please deposit funds.');
      return;
    }
    setErrorMsg(null);
    sounds.playBetPlaced();
    onConfirmBet(category, target, totalBetAmount, payoutMultiplier);
    onClose();
  };

  const quickStakes = [10, 50, 100, 500, 1000, 5000];
  const multipliers = [1, 2, 5, 10, 20, 50];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white border-2 border-slate-200/90 shadow-2xl rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto text-slate-900 dark:bg-[#1c385c] dark:border-[#2c5484] dark:text-white">
        {/* 5XBET Bet Slip Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#2c5484]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#0066cc] via-[#00a3ff] to-[#00e5ff] text-white flex items-center justify-center font-black text-xs shadow-md">
              <span className="italic">5X</span>
            </div>
            <div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                5XBET Official Bet Slip
              </div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
                <span className="capitalize">{category} Market</span>
                <span className="bg-blue-50 text-blue-700 font-mono px-2 py-0.5 rounded text-xs font-bold border border-blue-200 dark:bg-[#142844] dark:text-[#00c8ff] dark:border-[#254a75]">
                  Target: {target}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-[#254a75] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Odds Highlight Card */}
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 dark:bg-[#142844] dark:border-[#254a75] flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-300 font-medium">Selected Market Odds</div>
            <div className="font-extrabold text-slate-900 dark:text-white text-sm capitalize">
              {category} ({target})
            </div>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-slate-500 dark:text-slate-300 block">Decimal Odds</span>
            <span className="font-mono font-black text-lg text-blue-600 dark:text-[#00c8ff]">
              {payoutMultiplier.toFixed(2)}
            </span>
          </div>
        </div>

        {/* 1. Quick Stake Selection */}
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
            Quick Stake (₹ INR)
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {quickStakes.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setBaseAmount(val);
                }}
                className={`py-2 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  baseAmount === val
                    ? 'bg-[#0099ff] text-white shadow-sm border border-[#0099ff]'
                    : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200 dark:bg-[#142844] dark:text-slate-200 dark:hover:bg-[#204066] dark:border-[#254a75]'
                }`}
              >
                ₹{val}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Quantity & Custom Multiplier Stepper */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
              Tickets / Quantity
            </label>
            <div className="flex items-center justify-between bg-slate-50 dark:bg-[#142844] p-1 rounded-xl border border-slate-200 dark:border-[#254a75]">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setQuantity(Math.max(1, quantity - 1));
                }}
                className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shadow-xs dark:bg-[#1c385c] dark:hover:bg-[#254a75] dark:text-white font-black text-sm flex items-center justify-center cursor-pointer transition-colors"
              >
                -
              </button>
              <div className="font-mono font-black text-sm text-slate-900 dark:text-white tabular-nums">
                {quantity}
              </div>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setQuantity(quantity + 1);
                }}
                className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shadow-xs dark:bg-[#1c385c] dark:hover:bg-[#254a75] dark:text-white font-black text-sm flex items-center justify-center cursor-pointer transition-colors"
              >
                +
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
              Multiplier Boost
            </label>
            <div className="flex items-center justify-between bg-slate-50 dark:bg-[#142844] p-1 rounded-xl border border-slate-200 dark:border-[#254a75]">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setMultiplierVal(Math.max(1, multiplierVal - 1));
                }}
                className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shadow-xs dark:bg-[#1c385c] dark:hover:bg-[#254a75] dark:text-white font-black text-sm flex items-center justify-center cursor-pointer transition-colors"
              >
                -
              </button>
              <div className="font-mono font-black text-sm text-blue-600 dark:text-cyan-300 tabular-nums">
                ×{multiplierVal}
              </div>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setMultiplierVal(multiplierVal + 1);
                }}
                className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shadow-xs dark:bg-[#1c385c] dark:hover:bg-[#254a75] dark:text-white font-black text-sm flex items-center justify-center cursor-pointer transition-colors"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Quick Multiplier Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {multipliers.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                sounds.playClick();
                setMultiplierVal(m);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                multiplierVal === m
                  ? 'bg-[#0099ff] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 dark:bg-[#142844] dark:text-slate-300 dark:border-[#254a75]'
              }`}
            >
              ×{m}
            </button>
          ))}
        </div>

        {/* 5XBET Bet Summary Slip Box */}
        <div className="bg-slate-50 dark:bg-[#142844] rounded-xl p-3.5 border border-slate-200 dark:border-[#254a75] space-y-2 text-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
            <span>Total Stake Amount:</span>
            <span className="font-mono font-black text-slate-900 dark:text-white text-sm tabular-nums">
              ₹{totalBetAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
            <span>Potential Return (Gross):</span>
            <span className="font-mono font-black text-emerald-600 dark:text-[#8bc53f] text-base tabular-nums">
              ₹{potentialPayout.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-200 dark:border-[#254a75] text-[11px]">
            <span>Account Balance:</span>
            <span className={`font-mono font-bold tabular-nums ${hasEnoughBalance ? 'text-blue-600 dark:text-cyan-300' : 'text-rose-600 dark:text-rose-400'}`}>
              ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Insufficient Balance Notice */}
        {!hasEnoughBalance && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 dark:bg-rose-950/80 dark:border-rose-500/60 flex items-center justify-between gap-2 text-rose-700 dark:text-rose-300 text-xs">
            <span>Insufficient funds in wallet.</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDeposit();
              }}
              className="px-3 py-1 rounded-lg bg-[#8bc53f] hover:bg-[#7cb337] text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
            >
              + Deposit
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        )}

        {errorMsg && hasEnoughBalance && (
          <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/80 p-2.5 rounded-xl border border-rose-300 dark:border-rose-500/60 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Unauthenticated Alert */}
        {!isAuthenticated && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 dark:bg-[#15325b] dark:border-[#0099ff]/50 flex items-center gap-2.5 text-slate-700 dark:text-slate-200 text-xs">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-[#23a8ff] shrink-0" />
            <span>Sign in to confirm this bet slip and claim your ₹100 registration bonus.</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 dark:bg-[#15325b] dark:hover:bg-[#1c406d] dark:text-slate-300 font-bold text-xs transition-colors cursor-pointer dark:border-[#1c406d]"
          >
            Cancel
          </button>
          {!isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onRequireAuth();
              }}
              className="flex-[2] h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] text-slate-950 font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
            >
              <Zap className="w-3.5 h-3.5 text-slate-950 fill-current" />
              <span>LOG IN TO PLACE BET</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!hasEnoughBalance}
              onClick={handleConfirm}
              className="flex-[2] h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-md flex items-center justify-center gap-1.5"
            >
              <span>PLACE A BET · ₹{totalBetAmount.toLocaleString()}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

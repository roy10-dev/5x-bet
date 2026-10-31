import React, { useState, useEffect } from 'react';
import { X, Check, AlertCircle, Coins, ShieldCheck, ArrowRight } from 'lucide-react';
import { BetCategory, BetTarget, getMultiplier } from '../game/rules';
import { sounds } from '../utils/audio';

interface BetSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: BetCategory | null;
  target: BetTarget | null;
  walletBalance: number;
  initialMultiplier?: number;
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
  onConfirmBet,
  onOpenDeposit,
}) => {
  const [baseAmount, setBaseAmount] = useState<number>(10);
  const [quantity, setQuantity] = useState<number>(1);
  const [multiplierVal, setMultiplierVal] = useState<number>(initialMultiplier);
  const [agreedToRules, setAgreedToRules] = useState<boolean>(true);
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

  // Render Target Label & Color Badge
  const renderTargetHeader = () => {
    if (category === 'number') {
      return (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-red-600 flex items-center justify-center text-white font-mono font-black text-xl shadow-md border border-white/30">
            {target}
          </div>
          <div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Select Number
            </div>
            <div className="text-base font-bold text-white flex items-center gap-2">
              Number {target}
              <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-600/30">
                9x Payout
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (category === 'color') {
      const colorBg =
        target === 'green'
          ? 'bg-emerald-600'
          : target === 'violet'
          ? 'bg-purple-600'
          : 'bg-rose-600';
      return (
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl ${colorBg} flex items-center justify-center text-white font-bold text-xs shadow-md border border-white/20 capitalize`}>
            {target}
          </div>
          <div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Select Color
            </div>
            <div className="text-base font-bold text-white capitalize flex items-center gap-2">
              {target}
              <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-600/30">
                {payoutMultiplier}x Payout
              </span>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-indigo-700 flex items-center justify-center text-white font-bold text-sm shadow-md border border-white/20 capitalize">
          {target}
        </div>
        <div>
          <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
            Select Size
          </div>
          <div className="text-base font-bold text-white capitalize flex items-center gap-2">
            {target === 'big' ? 'Big (5-9)' : 'Small (0-4)'}
            <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-600/30">
              2x Payout
            </span>
          </div>
        </div>
      </div>
    );
  };

  const handleConfirm = () => {
    if (!agreedToRules) {
      setErrorMsg('Please accept the pre-sale rules to place your bet.');
      return;
    }
    if (!hasEnoughBalance) {
      setErrorMsg('Insufficient balance. Please deposit funds into your wallet.');
      return;
    }
    setErrorMsg(null);
    sounds.playBetPlaced();
    onConfirmBet(category, target, totalBetAmount, payoutMultiplier);
    onClose();
  };

  const baseValues = [10, 100, 1000, 5000];
  const multipliers = [1, 5, 10, 20, 50, 100];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          {renderTargetHeader()}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Base Contract Amount Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">
            Contract Money (₹)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {baseValues.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setBaseAmount(val);
                }}
                className={`py-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                  baseAmount === val
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-950 border border-rose-400'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 border border-slate-700/60'
                }`}
              >
                ₹{val}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Quantity & Stepper */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">
            Number of Contracts
          </label>
          <div className="flex items-center justify-between bg-slate-950/60 p-1.5 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setQuantity(Math.max(1, quantity - 1));
              }}
              className="w-10 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-lg flex items-center justify-center cursor-pointer transition-colors"
            >
              -
            </button>
            <div className="text-center font-mono font-bold text-base text-white">
              {quantity}
            </div>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setQuantity(quantity + 1);
              }}
              className="w-10 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-lg flex items-center justify-center cursor-pointer transition-colors"
            >
              +
            </button>
          </div>
        </div>

        {/* 3. Quick Multipliers (X1, X5, X10, X20, X50, X100) */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">
            Quick Multiplier
          </label>
          <div className="grid grid-cols-6 gap-1.5">
            {multipliers.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setMultiplierVal(m);
                }}
                className={`py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                  multiplierVal === m
                    ? 'bg-amber-500 text-slate-950 font-bold border border-amber-300 shadow-sm'
                    : 'bg-slate-800/60 text-slate-400 hover:bg-slate-800 hover:text-white border border-slate-700/50'
                }`}
              >
                X{m}
              </button>
            ))}
          </div>
        </div>

        {/* Calculation Summary Box */}
        <div className="bg-slate-950/80 rounded-xl p-3 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Bet Amount:</span>
            <span className="font-mono font-bold text-white text-sm">
              ₹{totalBetAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Potential Winning Payout:</span>
            <span className="font-mono font-bold text-emerald-400 text-sm">
              ₹{potentialPayout.toLocaleString()} ({payoutMultiplier}x)
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/60">
            <span>Your Available Balance:</span>
            <span className={`font-mono font-semibold ${hasEnoughBalance ? 'text-slate-300' : 'text-rose-400'}`}>
              ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Insufficient Balance Alert */}
        {!hasEnoughBalance && (
          <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/50 flex items-center justify-between gap-2 text-rose-300 text-xs">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Insufficient balance for this bet.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDeposit();
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors shrink-0"
            >
              Deposit
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Validation error msg */}
        {errorMsg && hasEnoughBalance && (
          <div className="text-xs text-rose-400 bg-rose-950/50 p-2 rounded-lg border border-rose-800 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Pre-sale Rules Checkbox */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="presale-agree"
            checked={agreedToRules}
            onChange={(e) => setAgreedToRules(e.target.checked)}
            className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 bg-slate-800 border-slate-700 cursor-pointer"
          />
          <label htmlFor="presale-agree" className="text-xs text-slate-400 cursor-pointer select-none">
            I agree to the <span className="text-rose-400 font-semibold underline">Pre-Sale Rules</span>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!hasEnoughBalance}
            onClick={handleConfirm}
            className="flex-[2] py-3 rounded-xl bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs shadow-lg shadow-rose-950/60 border border-rose-400/30 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Confirm Bet [ ₹{totalBetAmount.toLocaleString()} ]
          </button>
        </div>
      </div>
    </div>
  );
};

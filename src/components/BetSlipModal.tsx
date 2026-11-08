import React, { useState, useEffect } from 'react';
import { X, AlertCircle, ArrowRight } from 'lucide-react';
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

  const handleConfirm = () => {
    if (!agreedToRules) {
      setErrorMsg('Please confirm agreement to game rules.');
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

  const baseValues = [10, 100, 1000, 5000];
  const multipliers = [1, 5, 10, 20, 50, 100];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-stone-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-t-2xl sm:rounded-2xl p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <div className="text-xs text-stone-400 font-medium uppercase tracking-wider">
              Place Stake
            </div>
            <div className="text-base font-bold text-stone-900 flex items-center gap-2 mt-0.5">
              <span className="capitalize">{category}</span>
              <span className="font-mono text-stone-700">[{target}]</span>
              <span className="text-xs font-mono font-medium text-stone-500">
                · {payoutMultiplier}x Payout
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="w-8 h-8 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Base Stake */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
            Contract Unit (₹)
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
                className={`py-2 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  baseAmount === val
                    ? 'bg-stone-900 text-white shadow-2xs'
                    : 'bg-stone-50 text-stone-700 hover:bg-stone-100 border border-stone-200/80'
                }`}
              >
                ₹{val}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Quantity Stepper */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
            Quantity
          </label>
          <div className="flex items-center justify-between bg-stone-50 p-1.5 rounded-xl border border-stone-200/80">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setQuantity(Math.max(1, quantity - 1));
              }}
              className="w-9 h-8 rounded-lg bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/80 font-bold text-sm flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
            >
              -
            </button>
            <div className="text-center font-mono font-bold text-sm text-stone-900 tabular-nums">
              {quantity}
            </div>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setQuantity(quantity + 1);
              }}
              className="w-9 h-8 rounded-lg bg-white hover:bg-stone-100 text-stone-800 border border-stone-200/80 font-bold text-sm flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
            >
              +
            </button>
          </div>
        </div>

        {/* 3. Multipliers */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
            Multiplier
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
                className={`py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  multiplierVal === m
                    ? 'bg-stone-900 text-white shadow-2xs'
                    : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200/80'
                }`}
              >
                ×{m}
              </button>
            ))}
          </div>
        </div>

        {/* Calculation Summary Box */}
        <div className="bg-stone-50 rounded-xl p-3.5 border border-stone-200/80 space-y-2 text-xs">
          <div className="flex items-center justify-between text-stone-600">
            <span>Total Stake:</span>
            <span className="font-mono font-bold text-stone-900 text-sm tabular-nums">
              ₹{totalBetAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between text-stone-600">
            <span>Potential Return:</span>
            <span className="font-mono font-bold text-emerald-700 text-sm tabular-nums">
              ₹{potentialPayout.toLocaleString()} ({payoutMultiplier}x)
            </span>
          </div>
          <div className="flex items-center justify-between text-stone-500 pt-1.5 border-t border-stone-200/60 text-[11px]">
            <span>Available Balance:</span>
            <span className={`font-mono font-semibold tabular-nums ${hasEnoughBalance ? 'text-stone-800' : 'text-rose-600'}`}>
              ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Insufficient Balance Notice */}
        {!hasEnoughBalance && (
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-rose-700 text-xs">
            <span>Insufficient balance.</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDeposit();
              }}
              className="px-2.5 py-1 rounded-md bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs flex items-center gap-1 cursor-pointer"
            >
              Deposit
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        )}

        {errorMsg && hasEnoughBalance && (
          <div className="text-xs text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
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
            className="flex-1 h-10 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!hasEnoughBalance}
            onClick={handleConfirm}
            className="flex-[2] h-10 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs shadow-2xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Confirm Stake · ₹{totalBetAmount.toLocaleString()}
          </button>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Lock, Dice5, Zap, Shield, ArrowRight } from 'lucide-react';
import { BetCategory, BetTarget, Bet } from '../game/rules';
import { sounds } from '../utils/audio';

interface BettingGridProps {
  isLocked: boolean;
  onSelectBet: (category: BetCategory, target: BetTarget, presetMultiplier?: number) => void;
  userActiveBets: Bet[];
  isAuthenticated?: boolean;
  onRequireAuth?: (initialTab?: 'signin' | 'signup') => void;
}

export const BettingGrid: React.FC<BettingGridProps> = ({
  isLocked,
  onSelectBet,
  userActiveBets,
  isAuthenticated = false,
  onRequireAuth,
}) => {
  const getUserBetTotal = (category: BetCategory, target: BetTarget): number => {
    return userActiveBets
      .filter((b) => b.category === category && String(b.target) === String(target))
      .reduce((sum, b) => sum + b.amount, 0);
  };

  const handleTileClick = (category: BetCategory, target: BetTarget) => {
    if (!isAuthenticated) {
      sounds.playClick();
      onRequireAuth?.('signin');
      return;
    }
    if (isLocked) {
      sounds.playFreezeWarning();
      return;
    }
    sounds.playClick();
    onSelectBet(category, target);
  };

  const handleRandomNumber = () => {
    if (!isAuthenticated) {
      sounds.playClick();
      onRequireAuth?.('signin');
      return;
    }
    if (isLocked) {
      sounds.playFreezeWarning();
      return;
    }
    sounds.playClick();
    const randomNum = Math.floor(Math.random() * 10);
    onSelectBet('number', randomNum);
  };

  const numbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  return (
    <div className="relative bg-white border-2 border-slate-200/90 shadow-[0_8px_30px_rgba(0,30,80,0.06)] rounded-2xl p-4 sm:p-5 space-y-5 select-none text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:via-[#10243e] dark:to-[#0a182c] dark:border-[#255085] dark:text-white overflow-hidden">
      {/* 5XBET Locked Freeze Overlay */}
      {isLocked && (
        <div className="absolute inset-0 bg-slate-900/60 dark:bg-[#06101e]/85 backdrop-blur-xs z-20 flex flex-col items-center justify-center p-4">
          <div className="bg-white dark:bg-gradient-to-b dark:from-[#1a3860] dark:to-[#0e213b] px-6 py-4 rounded-2xl shadow-2xl border border-rose-500 text-center space-y-1.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wider text-rose-600 dark:text-rose-400">
              <Lock className="w-4 h-4 animate-bounce" />
              <span>Betting Window Closed · Settling Outcome</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-cyan-200">
              Authoritative risk-minimization engine running...
            </p>
          </div>
        </div>
      )}

      {/* Guest Authentication Banner */}
      {!isAuthenticated && (
        <div className="relative bg-gradient-to-r from-blue-50 via-sky-50 to-indigo-50 border-2 border-blue-200 text-slate-900 dark:from-[#173a66] dark:via-[#1d4c85] dark:to-[#123157] dark:border-[#316cb3] dark:text-white p-3.5 sm:p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0099ff] to-[#0055b3] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Zap className="w-5 h-5 text-amber-300" />
            </div>
            <div className="text-xs">
              <div className="font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span className="text-sm">Sign In to Bet with ₹100 Welcome Credit</span>
                <span className="text-[10px] bg-gradient-to-r from-[#8bc53f] to-[#6ea32f] text-slate-950 font-black px-2 py-0.5 rounded-full uppercase shadow-xs">
                  Free Credit
                </span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-cyan-200 truncate mt-0.5">
                Official 5XBET Arena: Sign in or register to place bets and claim payouts.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => onRequireAuth?.('signin')}
              className="h-8.5 px-3.5 rounded-lg bg-[#1875bb] hover:bg-[#1e8de0] text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => onRequireAuth?.('signup')}
              className="h-8.5 px-4 rounded-lg bg-gradient-to-r from-[#8bc53f] to-[#76b031] hover:from-[#9de340] active:scale-95 text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center"
            >
              Registration
            </button>
          </div>
        </div>
      )}

      {/* 1. COLOR PREDICTION MARKET */}
      <div>
        <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider mb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 dark:bg-[#00e5ff] shadow-sm" />
            <span className="text-slate-900 dark:text-white text-xs sm:text-sm">1X2 Color Prediction</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">Commission: 2%</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {/* Green (2.00x) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'green')}
            className="relative p-4 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white border-2 border-emerald-500 shadow-[0_4px_16px_rgba(16,185,129,0.3)] dark:from-[#0c2e22] dark:via-[#09221a] dark:to-[#071612] dark:border-emerald-500/60 active:scale-98 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 group"
          >
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm group-hover:scale-110 transition-transform" />
              <span className="font-black text-base text-white uppercase tracking-tight drop-shadow-sm">Green</span>
            </div>
            <div className="px-3 py-1 rounded-lg bg-black/20 text-white border border-white/30 text-xs font-mono font-black group-hover:bg-white group-hover:text-emerald-700 transition-colors shadow-xs">
              2.00x
            </div>
            <span className="text-[10px] text-emerald-100 dark:text-emerald-400/80 font-bold">Digits: 1, 3, 7, 9 (+5)</span>
            {getUserBetTotal('color', 'green') > 0 && (
              <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[10px] font-black px-2 py-0.5 rounded-full shadow border border-white/20">
                ₹{getUserBetTotal('color', 'green')}
              </span>
            )}
          </button>

          {/* Violet (4.50x) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'violet')}
            className="relative p-4 rounded-xl bg-gradient-to-b from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white border-2 border-purple-500 shadow-[0_4px_16px_rgba(168,85,247,0.3)] dark:from-[#2b103e] dark:via-[#1f0b2e] dark:to-[#12071c] dark:border-purple-500/60 active:scale-98 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 group"
          >
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm group-hover:scale-110 transition-transform" />
              <span className="font-black text-base text-white uppercase tracking-tight drop-shadow-sm">Violet</span>
            </div>
            <div className="px-3 py-1 rounded-lg bg-black/20 text-white border border-white/30 text-xs font-mono font-black group-hover:bg-white group-hover:text-purple-700 transition-colors shadow-xs">
              4.50x
            </div>
            <span className="text-[10px] text-purple-100 dark:text-purple-300/80 font-bold">Digits: 0 & 5</span>
            {getUserBetTotal('color', 'violet') > 0 && (
              <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[10px] font-black px-2 py-0.5 rounded-full shadow border border-white/20">
                ₹{getUserBetTotal('color', 'violet')}
              </span>
            )}
          </button>

          {/* Red (2.00x) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'red')}
            className="relative p-4 rounded-xl bg-gradient-to-b from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white border-2 border-rose-500 shadow-[0_4px_16px_rgba(244,63,94,0.3)] dark:from-[#350d1a] dark:via-[#240811] dark:to-[#14050a] dark:border-rose-500/60 active:scale-98 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 group"
          >
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm group-hover:scale-110 transition-transform" />
              <span className="font-black text-base text-white uppercase tracking-tight drop-shadow-sm">Red</span>
            </div>
            <div className="px-3 py-1 rounded-lg bg-black/20 text-white border border-white/30 text-xs font-mono font-black group-hover:bg-white group-hover:text-rose-700 transition-colors shadow-xs">
              2.00x
            </div>
            <span className="text-[10px] text-rose-100 dark:text-rose-400/80 font-bold">Digits: 2, 4, 6, 8 (+0)</span>
            {getUserBetTotal('color', 'red') > 0 && (
              <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[10px] font-black px-2 py-0.5 rounded-full shadow border border-white/20">
                ₹{getUserBetTotal('color', 'red')}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 2. OVER / UNDER TOTAL SIZE MARKET */}
      <div>
        <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider mb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm" />
            <span className="text-slate-900 dark:text-white text-xs sm:text-sm">Over / Under 4.5 (Big / Small)</span>
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-300 font-bold font-mono">Odds: 2.00x</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Big (Over 4.5) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'big')}
            className="relative p-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white border-2 border-blue-500 shadow-[0_4px_14px_rgba(37,99,235,0.25)] dark:from-[#0d2a4c] dark:via-[#123661] dark:to-[#0c2442] dark:border-[#2b64a8] active:scale-98 flex items-center justify-between px-4 transition-all cursor-pointer disabled:opacity-50 group"
          >
            <div>
              <div className="font-black text-sm sm:text-base text-white tracking-tight text-left">Over 4.5 (Big)</div>
              <div className="text-[11px] text-blue-100 dark:text-cyan-300 font-semibold text-left">Digits: 5, 6, 7, 8, 9</div>
            </div>
            <div className="px-3 py-1 rounded-lg bg-white/20 text-white border border-white/30 text-xs font-mono font-black group-hover:bg-white group-hover:text-blue-700 transition-colors shadow-xs">
              2.00x
            </div>
            {getUserBetTotal('size', 'big') > 0 && (
              <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[10px] font-black px-2 py-0.5 rounded-full shadow border border-white/20">
                ₹{getUserBetTotal('size', 'big')}
              </span>
            )}
          </button>

          {/* Small (Under 4.5) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'small')}
            className="relative p-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black border-2 border-amber-400 shadow-[0_4px_14px_rgba(245,158,11,0.25)] dark:from-[#0d2a4c] dark:via-[#123661] dark:to-[#0c2442] dark:text-white dark:border-[#2b64a8] active:scale-98 flex items-center justify-between px-4 transition-all cursor-pointer disabled:opacity-50 group"
          >
            <div>
              <div className="font-black text-sm sm:text-base text-slate-950 dark:text-white tracking-tight text-left">Under 4.5 (Small)</div>
              <div className="text-[11px] text-amber-950 dark:text-cyan-300 font-semibold text-left">Digits: 0, 1, 2, 3, 4</div>
            </div>
            <div className="px-3 py-1 rounded-lg bg-black/20 text-slate-950 border border-black/20 text-xs font-mono font-black group-hover:bg-slate-950 group-hover:text-amber-400 dark:bg-[#07172b] dark:text-[#00e5ff] transition-colors shadow-xs">
              2.00x
            </div>
            {getUserBetTotal('size', 'small') > 0 && (
              <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[10px] font-black px-2 py-0.5 rounded-full shadow border border-white/20">
                ₹{getUserBetTotal('size', 'small')}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 3. EXACT DIGIT MARKET (9.00x Super Multiplier) */}
      <div>
        <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider mb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8bc53f] shadow-sm" />
            <span className="text-slate-900 dark:text-white text-xs sm:text-sm">Exact Digit Selection</span>
          </div>
          <span className="text-xs font-black text-emerald-800 bg-emerald-100 border border-emerald-300 dark:text-[#8bc53f] dark:bg-emerald-950/70 dark:border-emerald-500/40 px-2 py-0.5 rounded-md">
            Super Payout 9.00x
          </span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {numbers.map((num) => {
            const betAmount = getUserBetTotal('number', num);

            // 0 & 5 split styles
            const isZero = num === 0;
            const isFive = num === 5;
            const isGreen = [1, 3, 7, 9].includes(num);

            return (
              <button
                key={num}
                type="button"
                disabled={isLocked}
                onClick={() => handleTileClick('number', num)}
                className={`relative py-3.5 px-1.5 rounded-xl border-2 transition-all cursor-pointer disabled:opacity-50 flex flex-col items-center justify-between gap-1.5 shadow-sm group ${
                  isZero
                    ? 'bg-purple-50/70 hover:bg-purple-100 text-purple-900 border-purple-300 hover:border-purple-500 dark:bg-gradient-to-b dark:from-[#2a1140] dark:via-[#1c0c2a] dark:to-[#0c182c] dark:border-purple-500/70 dark:text-white'
                    : isFive
                    ? 'bg-teal-50/70 hover:bg-teal-100 text-teal-900 border-teal-300 hover:border-teal-500 dark:bg-gradient-to-b dark:from-[#113a30] dark:via-[#0c2420] dark:to-[#0c182c] dark:border-emerald-500/70 dark:text-white'
                    : isGreen
                    ? 'bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 border-emerald-300 hover:border-emerald-500 dark:bg-gradient-to-b dark:from-[#0e3024] dark:to-[#0b1c2e] dark:border-emerald-500/60 dark:text-white'
                    : 'bg-rose-50/70 hover:bg-rose-100 text-rose-900 border-rose-300 hover:border-rose-500 dark:bg-gradient-to-b dark:from-[#350f1c] dark:to-[#0b1c2e] dark:border-rose-500/60 dark:text-white'
                }`}
              >
                <span className="font-black text-xl sm:text-2xl font-mono leading-none group-hover:scale-115 transition-transform drop-shadow-xs">
                  {num}
                </span>

                <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-white/80 border border-slate-200 text-slate-700 dark:bg-[#061220] dark:border-cyan-500/30 dark:text-cyan-300 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  9.00x
                </span>

                {betAmount > 0 && (
                  <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[9px] font-black px-1.5 py-0.5 rounded-full shadow border border-white/20">
                    ₹{betAmount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. QUICK STAKE MULTIPLIERS & RANDOM SELECTION */}
      <div className="pt-3 border-t border-slate-200 dark:border-[#1f4779] flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={isLocked}
          onClick={handleRandomNumber}
          className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0 shadow-sm disabled:opacity-50 dark:bg-gradient-to-r dark:from-[#173d6e] dark:to-[#205294] dark:border-[#3372c2]/50"
        >
          <Dice5 className="w-4 h-4 text-amber-300" />
          <span>Lucky Random Pick</span>
        </button>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 mr-1 hidden sm:inline">Multiplier:</span>
          {[1, 5, 10, 20, 50, 100].map((mult) => (
            <button
              key={mult}
              type="button"
              disabled={isLocked}
              onClick={() => {
                sounds.playClick();
                onSelectBet('color', 'green', mult);
              }}
              className="h-8.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 dark:bg-[#0a1a2e] dark:hover:bg-[#15345b] dark:text-cyan-300 dark:border-[#214a7a] font-mono font-black text-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50 shadow-xs"
            >
              ×{mult}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

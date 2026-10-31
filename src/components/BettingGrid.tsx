import React from 'react';
import { Sparkles, Lock, Dice5 } from 'lucide-react';
import { BetCategory, BetTarget, getMultiplier, Bet } from '../game/rules';
import { sounds } from '../utils/audio';

interface BettingGridProps {
  isLocked: boolean;
  onSelectBet: (category: BetCategory, target: BetTarget, presetMultiplier?: number) => void;
  userActiveBets: Bet[];
}

export const BettingGrid: React.FC<BettingGridProps> = ({
  isLocked,
  onSelectBet,
  userActiveBets,
}) => {
  // Helper to find sum of user bets placed on a specific category/target in this round
  const getUserBetTotal = (category: BetCategory, target: BetTarget): number => {
    return userActiveBets
      .filter((b) => b.category === category && String(b.target) === String(target))
      .reduce((sum, b) => sum + b.amount, 0);
  };

  const handleTileClick = (category: BetCategory, target: BetTarget) => {
    if (isLocked) {
      sounds.playFreezeWarning();
      return;
    }
    sounds.playClick();
    onSelectBet(category, target);
  };

  const handleRandomNumber = () => {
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
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 shadow-xl space-y-3 relative overflow-hidden">
      {/* If locked, optional subtle overlay indicator */}
      {isLocked && (
        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1.5px] z-20 flex flex-col items-center justify-center pointer-events-auto select-none p-4">
          <div className="bg-rose-950/90 border border-rose-500/80 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-rose-200">
            <Lock className="w-5 h-5 text-rose-400 animate-bounce" />
            <div className="text-left">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
                Betting Locked
              </div>
              <div className="text-[11px] text-slate-300">
                Risk Engine is computing final outcome...
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. TOP ROW: COLOR SELECTION (Green, Violet, Red) */}
      <div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold mb-1.5 px-1">
          <span>COLOR PREDICTION</span>
          <span className="text-slate-500 text-[10px]">Multiplier: Green/Red 2x, Violet 4.5x</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {/* Green */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'green')}
            className="group relative flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 text-white font-bold shadow-md shadow-emerald-950/50 border border-emerald-400/40 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-sm font-black tracking-wide drop-shadow">Green</span>
            <span className="text-[10px] font-semibold text-emerald-200 bg-emerald-950/60 px-1.5 py-0.5 rounded-full mt-1 border border-emerald-500/30">
              2x Payout
            </span>
            {getUserBetTotal('color', 'green') > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-lg border border-slate-900 animate-pulse">
                ₹{getUserBetTotal('color', 'green')}
              </span>
            )}
          </button>

          {/* Violet */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'violet')}
            className="group relative flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-gradient-to-br from-purple-600 to-violet-800 hover:from-purple-500 hover:to-violet-700 text-white font-bold shadow-md shadow-purple-950/50 border border-purple-400/40 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-sm font-black tracking-wide drop-shadow">Violet</span>
            <span className="text-[10px] font-semibold text-purple-200 bg-purple-950/60 px-1.5 py-0.5 rounded-full mt-1 border border-purple-500/30">
              4.5x Payout
            </span>
            {getUserBetTotal('color', 'violet') > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-lg border border-slate-900 animate-pulse">
                ₹{getUserBetTotal('color', 'violet')}
              </span>
            )}
          </button>

          {/* Red */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'red')}
            className="group relative flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-gradient-to-br from-rose-600 to-red-800 hover:from-rose-500 hover:to-red-700 text-white font-bold shadow-md shadow-rose-950/50 border border-rose-400/40 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-sm font-black tracking-wide drop-shadow">Red</span>
            <span className="text-[10px] font-semibold text-rose-200 bg-rose-950/60 px-1.5 py-0.5 rounded-full mt-1 border border-rose-500/30">
              2x Payout
            </span>
            {getUserBetTotal('color', 'red') > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-lg border border-slate-900 animate-pulse">
                ₹{getUserBetTotal('color', 'red')}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 2. MIDDLE ROW: SIZE SELECTION (Big [5-9], Small [0-4]) */}
      <div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold mb-1.5 px-1">
          <span>SIZE SPECULATION</span>
          <span className="text-slate-500 text-[10px]">Multiplier: 2x</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Big [5-9] */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'big')}
            className="relative flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-amber-700/80 via-amber-600/70 to-orange-700/80 hover:from-amber-600 hover:to-orange-600 text-white font-bold border border-amber-400/40 shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="text-left">
              <div className="text-base font-black tracking-wide">Big</div>
              <div className="text-[10px] text-amber-200 font-medium">Numbers [ 5, 6, 7, 8, 9 ]</div>
            </div>
            <div className="bg-amber-950/80 text-amber-300 text-xs font-mono font-bold px-2 py-1 rounded-lg border border-amber-500/40">
              2x
            </div>
            {getUserBetTotal('size', 'big') > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-lg border border-slate-900 animate-pulse">
                ₹{getUserBetTotal('size', 'big')}
              </span>
            )}
          </button>

          {/* Small [0-4] */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'small')}
            className="relative flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-sky-700/80 via-blue-600/70 to-indigo-700/80 hover:from-sky-600 hover:to-indigo-600 text-white font-bold border border-sky-400/40 shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="text-left">
              <div className="text-base font-black tracking-wide">Small</div>
              <div className="text-[10px] text-sky-200 font-medium">Numbers [ 0, 1, 2, 3, 4 ]</div>
            </div>
            <div className="bg-sky-950/80 text-sky-300 text-xs font-mono font-bold px-2 py-1 rounded-lg border border-sky-500/40">
              2x
            </div>
            {getUserBetTotal('size', 'small') > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-lg border border-slate-900 animate-pulse">
                ₹{getUserBetTotal('size', 'small')}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 3. BOTTOM GRID: 10 DISTINCT NUMBER SELECTOR TILES (0 through 9) */}
      <div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold mb-1.5 px-1">
          <span>NUMBER TILES (0 - 9)</span>
          <span className="text-amber-400 font-bold text-[10px]">Super Multiplier: 9x Payout</span>
        </div>

        {/* 2 rows of 5 balls */}
        <div className="grid grid-cols-5 gap-2.5">
          {numbers.map((num) => {
            const userBet = getUserBetTotal('number', num);

            // Ball styles corresponding to Daman / WinGo standard
            let ballGradient = '';
            if (num === 0) {
              // 0 is Violet & Red
              ballGradient = 'bg-gradient-to-tr from-purple-600 via-rose-500 to-red-600 border-purple-400';
            } else if (num === 5) {
              // 5 is Violet & Green
              ballGradient = 'bg-gradient-to-tr from-purple-600 via-emerald-500 to-teal-500 border-purple-400';
            } else if ([1, 3, 7, 9].includes(num)) {
              // Green
              ballGradient = 'bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-600 border-emerald-400';
            } else {
              // Red (2, 4, 6, 8)
              ballGradient = 'bg-gradient-to-tr from-rose-600 via-red-500 to-red-700 border-rose-400';
            }

            return (
              <button
                key={num}
                type="button"
                disabled={isLocked}
                onClick={() => handleTileClick('number', num)}
                className="group relative flex flex-col items-center justify-center p-1.5 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 hover:border-slate-500 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {/* 3D Ball Graphic */}
                <div
                  className={`w-12 h-12 rounded-full ${ballGradient} border-2 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform relative overflow-hidden`}
                >
                  {/* Subtle 3D glossy highlight */}
                  <div className="absolute top-1 left-2 w-4 h-2.5 rounded-full bg-white/40 blur-[1px] rotate-[-20deg]" />

                  {/* Number text */}
                  <span className="text-white font-black text-xl drop-shadow-md select-none font-mono">
                    {num}
                  </span>
                </div>

                <span className="text-[10px] font-mono font-semibold text-slate-400 group-hover:text-amber-300 mt-1">
                  9x
                </span>

                {/* User active bet chip badge */}
                {userBet > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-400 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-md border border-slate-950 animate-pulse">
                    ₹{userBet}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. QUICK MULTIPLIER / RANDOM STRIP */}
      <div className="flex items-center gap-1.5 pt-1 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          disabled={isLocked}
          onClick={handleRandomNumber}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-amber-500/30 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Dice5 className="w-3.5 h-3.5 text-amber-400" />
          Random
        </button>

        {[1, 5, 10, 20, 50, 100].map((mult) => (
          <button
            key={mult}
            type="button"
            disabled={isLocked}
            onClick={() => {
              sounds.playClick();
              // Pick popular default or trigger bet slip
              onSelectBet('color', 'green', mult);
            }}
            className="flex-1 min-w-[42px] py-1.5 px-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white font-mono font-semibold text-xs border border-slate-700 text-center transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            X{mult}
          </button>
        ))}
      </div>
    </div>
  );
};

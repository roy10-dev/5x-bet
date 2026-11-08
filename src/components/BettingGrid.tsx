import React from 'react';
import { Lock, Dice5 } from 'lucide-react';
import { BetCategory, BetTarget, Bet } from '../game/rules';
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
    <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs space-y-5 relative overflow-hidden">
      {/* Locked Overlay */}
      {isLocked && (
        <div className="absolute inset-0 bg-stone-900/30 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center p-4">
          <div className="bg-white px-5 py-3 rounded-xl shadow-lg border border-stone-200 text-center space-y-1">
            <div className="flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wider text-rose-700">
              <Lock className="w-4 h-4" />
              <span>Betting Closed (55s Freeze)</span>
            </div>
            <p className="text-xs text-stone-500">
              Outcome is currently being computed...
            </p>
          </div>
        </div>
      )}

      {/* 1. Color Selections */}
      <div>
        <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-2.5">
          <span>Color Options</span>
          <span className="font-mono text-stone-400">Green & Red: 2x · Violet: 4.5x</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {/* Green */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'green')}
            className="group relative flex flex-col items-center justify-center py-3.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-2xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-sm font-bold tracking-tight">Green</span>
            <span className="text-[11px] font-mono text-emerald-100 font-normal mt-0.5">2.0x</span>
            {getUserBetTotal('color', 'green') > 0 && (
              <span className="absolute top-2 right-2 bg-stone-950/80 text-white text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md">
                ₹{getUserBetTotal('color', 'green')}
              </span>
            )}
          </button>

          {/* Violet */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'violet')}
            className="group relative flex flex-col items-center justify-center py-3.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-2xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-sm font-bold tracking-tight">Violet</span>
            <span className="text-[11px] font-mono text-purple-100 font-normal mt-0.5">4.5x</span>
            {getUserBetTotal('color', 'violet') > 0 && (
              <span className="absolute top-2 right-2 bg-stone-950/80 text-white text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md">
                ₹{getUserBetTotal('color', 'violet')}
              </span>
            )}
          </button>

          {/* Red */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'red')}
            className="group relative flex flex-col items-center justify-center py-3.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-2xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-sm font-bold tracking-tight">Red</span>
            <span className="text-[11px] font-mono text-rose-100 font-normal mt-0.5">2.0x</span>
            {getUserBetTotal('color', 'red') > 0 && (
              <span className="absolute top-2 right-2 bg-stone-950/80 text-white text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md">
                ₹{getUserBetTotal('color', 'red')}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 2. Size Selections */}
      <div>
        <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-2.5">
          <span>Size Options</span>
          <span className="font-mono text-stone-400">Multiplier: 2.0x</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Big [5-9] */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'big')}
            className="relative flex items-center justify-between p-3.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold shadow-2xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="text-left">
              <div className="text-sm font-bold tracking-tight">Big</div>
              <div className="text-[11px] text-stone-400 font-mono font-normal">5, 6, 7, 8, 9</div>
            </div>
            <div className="text-xs font-mono font-semibold text-amber-400 bg-white/10 px-2 py-1 rounded-md">
              2.0x
            </div>
            {getUserBetTotal('size', 'big') > 0 && (
              <span className="absolute top-2 right-12 bg-amber-400 text-stone-950 text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md">
                ₹{getUserBetTotal('size', 'big')}
              </span>
            )}
          </button>

          {/* Small [0-4] */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'small')}
            className="relative flex items-center justify-between p-3.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold shadow-2xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="text-left">
              <div className="text-sm font-bold tracking-tight">Small</div>
              <div className="text-[11px] text-stone-400 font-mono font-normal">0, 1, 2, 3, 4</div>
            </div>
            <div className="text-xs font-mono font-semibold text-sky-400 bg-white/10 px-2 py-1 rounded-md">
              2.0x
            </div>
            {getUserBetTotal('size', 'small') > 0 && (
              <span className="absolute top-2 right-12 bg-sky-400 text-stone-950 text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md">
                ₹{getUserBetTotal('size', 'small')}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 3. Number Tiles (0-9) */}
      <div>
        <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-2.5">
          <span>Number Tiles</span>
          <span className="font-mono text-rose-700 font-bold">9.0x Payout</span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {numbers.map((num) => {
            const userBet = getUserBetTotal('number', num);

            let borderColor = 'border-stone-200';
            let colorDot = 'bg-stone-400';
            if (num === 0) {
              borderColor = 'border-purple-300';
              colorDot = 'bg-gradient-to-r from-purple-500 to-rose-500';
            } else if (num === 5) {
              borderColor = 'border-teal-300';
              colorDot = 'bg-gradient-to-r from-purple-500 to-emerald-500';
            } else if ([1, 3, 7, 9].includes(num)) {
              borderColor = 'border-emerald-300';
              colorDot = 'bg-emerald-500';
            } else {
              borderColor = 'border-rose-300';
              colorDot = 'bg-rose-500';
            }

            return (
              <button
                key={num}
                type="button"
                disabled={isLocked}
                onClick={() => handleTileClick('number', num)}
                className={`relative flex flex-col items-center justify-center p-2 rounded-xl bg-stone-50 hover:bg-white border ${borderColor} transition-all active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs group`}
              >
                <div className="flex items-center gap-1 mb-0.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${colorDot}`} />
                </div>
                <span className="font-mono font-extrabold text-lg sm:text-xl text-stone-900 leading-none group-hover:scale-105 transition-transform">
                  {num}
                </span>
                <span className="text-[10px] font-mono text-stone-400 mt-1 font-medium">
                  9x
                </span>

                {userBet > 0 && (
                  <span className="absolute -top-1 -right-1 bg-stone-900 text-white text-[9px] font-mono font-bold px-1 rounded-sm shadow-2xs">
                    ₹{userBet}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Quick Stepper / Random Multipliers Bar */}
      <div className="pt-2 border-t border-stone-100 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          disabled={isLocked}
          onClick={handleRandomNumber}
          className="h-8 px-3 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
        >
          <Dice5 className="w-3.5 h-3.5 text-stone-600" />
          <span>Random</span>
        </button>

        <div className="h-4 w-px bg-stone-200 shrink-0" />

        <div className="flex items-center gap-1 flex-1">
          {[1, 5, 10, 20, 50, 100].map((mult) => (
            <button
              key={mult}
              type="button"
              disabled={isLocked}
              onClick={() => {
                sounds.playClick();
                onSelectBet('color', 'green', mult);
              }}
              className="flex-1 min-w-[36px] h-8 rounded-lg bg-stone-50 hover:bg-stone-100 text-stone-700 hover:text-stone-900 font-mono font-semibold text-xs border border-stone-200/80 text-center transition-colors cursor-pointer disabled:opacity-50"
            >
              ×{mult}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

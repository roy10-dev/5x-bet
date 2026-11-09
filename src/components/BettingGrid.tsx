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
    <div className="bg-[#1c385c] border border-[#2c5484] rounded-xl p-4 sm:p-5 shadow-lg space-y-5 relative overflow-hidden select-none text-white">
      {/* 5XBET Locked Freeze Overlay */}
      {isLocked && (
        <div className="absolute inset-0 bg-[#0e1d33]/85 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center p-4">
          <div className="bg-[#18355a] px-6 py-4 rounded-xl shadow-2xl border border-[#2e629e] text-center space-y-1.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wider text-rose-400">
              <Lock className="w-4 h-4 animate-bounce" />
              <span>Betting Suspended · 5s Freeze</span>
            </div>
            <p className="text-xs text-[#9ec4f5]">
              Authoritative risk calculation active. Settle on server...
            </p>
          </div>
        </div>
      )}

      {/* Guest Authentication Banner: BOTH Log In & Registration (5XBET Style) */}
      {!isAuthenticated && (
        <div className="bg-gradient-to-r from-[#17365d] to-[#1e487c] text-white p-3 sm:p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md border border-[#2b5e9c]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#0099ff]/25 border border-[#0099ff]/50 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-[#38b6ff]" />
            </div>
            <div className="text-xs">
              <div className="font-black text-white flex items-center gap-1.5">
                <span>Sign In to Place Live Bets</span>
                <span className="text-[10px] bg-[#8bc53f] text-[#0a1829] font-black px-1.5 py-0.2 rounded uppercase">₹100 Bonus</span>
              </div>
              <div className="text-[11px] text-[#a9cef5] truncate mt-0.5">
                Official 5XBET Arena: register or log in with Google to place wagers
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {/* Log In Button */}
            <button
              type="button"
              onClick={() => onRequireAuth?.('signin')}
              className="h-8 px-3 rounded-lg bg-[#1c78bc] hover:bg-[#208ad8] text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm flex items-center justify-center"
            >
              Log In
            </button>
            {/* Registration Button */}
            <button
              type="button"
              onClick={() => onRequireAuth?.('signup')}
              className="h-8 px-3.5 rounded-lg bg-[#8bc53f] hover:bg-[#9de340] text-[#0a1829] font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm flex items-center justify-center"
            >
              Registration
            </button>
          </div>
        </div>
      )}

      {/* 1. COLOR PREDICTION MARKET (1xBet 1X2 Style Odds) */}
      <div>
        <div className="flex items-center justify-between text-xs text-[#8bb6e8] font-bold uppercase tracking-wider mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0099ff]" />
            <span>1X2 Color Market</span>
          </div>
          <span className="font-mono text-[11px] text-[#6997cc]">Standard Commission: 2%</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {/* Green (2.00) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'green')}
            className="relative p-3.5 rounded-lg bg-[#142e50] hover:bg-[#1a3c68] active:scale-98 border border-[#224d80] flex flex-col items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-50 group shadow-xs"
          >
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              <span className="font-black text-sm text-white uppercase tracking-tight">Green</span>
            </div>
            <div className="px-2 py-0.5 rounded bg-[#102642] border border-[#1f4879] text-xs font-mono font-black text-[#38b6ff] group-hover:text-white group-hover:bg-[#0099ff] transition-colors">
              2.00
            </div>
            {getUserBetTotal('color', 'green') > 0 && (
              <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-[#0a1829] text-[9px] font-black px-1.5 py-0.5 rounded shadow">
                ₹{getUserBetTotal('color', 'green')}
              </span>
            )}
          </button>

          {/* Violet (4.50) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'violet')}
            className="relative p-3.5 rounded-lg bg-[#142e50] hover:bg-[#1a3c68] active:scale-98 border border-[#224d80] flex flex-col items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-50 group shadow-xs"
          >
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400 shadow-[0_0_6px_rgba(192,132,252,0.8)]" />
              <span className="font-black text-sm text-white uppercase tracking-tight">Violet</span>
            </div>
            <div className="px-2 py-0.5 rounded bg-[#102642] border border-[#1f4879] text-xs font-mono font-black text-purple-300 group-hover:text-white group-hover:bg-purple-600 transition-colors">
              4.50
            </div>
            {getUserBetTotal('color', 'violet') > 0 && (
              <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-[#0a1829] text-[9px] font-black px-1.5 py-0.5 rounded shadow">
                ₹{getUserBetTotal('color', 'violet')}
              </span>
            )}
          </button>

          {/* Red (2.00) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'red')}
            className="relative p-3.5 rounded-lg bg-[#142e50] hover:bg-[#1a3c68] active:scale-98 border border-[#224d80] flex flex-col items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-50 group shadow-xs"
          >
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.8)]" />
              <span className="font-black text-sm text-white uppercase tracking-tight">Red</span>
            </div>
            <div className="px-2 py-0.5 rounded bg-[#102642] border border-[#1f4879] text-xs font-mono font-black text-rose-300 group-hover:text-white group-hover:bg-rose-600 transition-colors">
              2.00
            </div>
            {getUserBetTotal('color', 'red') > 0 && (
              <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-[#0a1829] text-[9px] font-black px-1.5 py-0.5 rounded shadow">
                ₹{getUserBetTotal('color', 'red')}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 2. OVER / UNDER TOTAL SIZE MARKET (1xBet Totals) */}
      <div>
        <div className="flex items-center justify-between text-xs text-[#8bb6e8] font-bold uppercase tracking-wider mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#38b6ff]" />
            <span>Total Over / Under (Threshold 4.5)</span>
          </div>
          <span className="font-mono text-[11px] text-[#6997cc]">Odds: 2.00</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Big (Over 4.5) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'big')}
            className="relative p-3 rounded-lg bg-[#142e50] hover:bg-[#1a3c68] active:scale-98 border border-[#224d80] flex items-center justify-between px-4 transition-all cursor-pointer disabled:opacity-50 group shadow-xs"
          >
            <div>
              <div className="font-black text-sm text-white tracking-tight text-left">Over 4.5 (Big)</div>
              <div className="text-[10px] text-[#739ecc] text-left">Winning Digits: 5, 6, 7, 8, 9</div>
            </div>
            <div className="px-2.5 py-1 rounded bg-[#102642] border border-[#1f4879] text-xs font-mono font-black text-[#38b6ff] group-hover:text-white group-hover:bg-[#0099ff] transition-colors">
              2.00
            </div>
            {getUserBetTotal('size', 'big') > 0 && (
              <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-[#0a1829] text-[9px] font-black px-1.5 py-0.5 rounded shadow">
                ₹{getUserBetTotal('size', 'big')}
              </span>
            )}
          </button>

          {/* Small (Under 4.5) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'small')}
            className="relative p-3 rounded-lg bg-[#142e50] hover:bg-[#1a3c68] active:scale-98 border border-[#224d80] flex items-center justify-between px-4 transition-all cursor-pointer disabled:opacity-50 group shadow-xs"
          >
            <div>
              <div className="font-black text-sm text-white tracking-tight text-left">Under 4.5 (Small)</div>
              <div className="text-[10px] text-[#739ecc] text-left">Winning Digits: 0, 1, 2, 3, 4</div>
            </div>
            <div className="px-2.5 py-1 rounded bg-[#102642] border border-[#1f4879] text-xs font-mono font-black text-[#38b6ff] group-hover:text-white group-hover:bg-[#0099ff] transition-colors">
              2.00
            </div>
            {getUserBetTotal('size', 'small') > 0 && (
              <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-[#0a1829] text-[9px] font-black px-1.5 py-0.5 rounded shadow">
                ₹{getUserBetTotal('size', 'small')}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 3. EXACT SCORE / NUMBER MARKET (1xBet Odds Grid) */}
      <div>
        <div className="flex items-center justify-between text-xs text-[#8bb6e8] font-bold uppercase tracking-wider mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#8bc53f]" />
            <span>Exact Digit Market (9.00 Odds)</span>
          </div>
          <span className="font-mono text-[11px] text-[#8bc53f]">High Payout 9.00x</span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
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
                className={`relative py-3 px-1 rounded-lg border transition-all cursor-pointer disabled:opacity-50 flex flex-col items-center justify-between gap-1 shadow-xs group ${
                  isZero
                    ? 'bg-gradient-to-b from-[#241738] to-[#162747] border-purple-500/50 hover:border-purple-400'
                    : isFive
                    ? 'bg-gradient-to-b from-[#133535] to-[#162747] border-emerald-500/50 hover:border-emerald-400'
                    : isGreen
                    ? 'bg-[#122e4d] border-[#1d4a7c] hover:border-emerald-400'
                    : 'bg-[#122e4d] border-[#1d4a7c] hover:border-rose-400'
                }`}
              >
                <span className="font-black text-lg sm:text-xl font-mono leading-none text-white group-hover:scale-110 transition-transform">
                  {num}
                </span>

                <span className="text-[10px] font-mono font-black text-[#00aeff] px-1 py-0.2 rounded bg-[#0b1c31] border border-[#1b3d64] group-hover:bg-[#0099ff] group-hover:text-white transition-colors">
                  9.00
                </span>

                {betAmount > 0 && (
                  <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-[#0a1829] text-[8px] font-black px-1 rounded shadow">
                    ₹{betAmount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. QUICK STAKE MULTIPLIERS & RANDOM SELECTION */}
      <div className="pt-2 border-t border-[#1b3e6c] flex items-center justify-between gap-2 overflow-x-auto">
        <button
          type="button"
          disabled={isLocked}
          onClick={handleRandomNumber}
          className="h-8.5 px-3 rounded-md bg-[#163863] hover:bg-[#1d467c] text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 border border-[#255288] disabled:opacity-50"
        >
          <Dice5 className="w-3.5 h-3.5 text-amber-300" />
          <span>Random Pick</span>
        </button>

        <div className="flex items-center gap-1">
          <span className="text-[10px] font-bold text-[#7199c9] mr-1 hidden sm:inline">Stake Multiplier:</span>
          {[1, 5, 10, 20, 50, 100].map((mult) => (
            <button
              key={mult}
              type="button"
              disabled={isLocked}
              onClick={() => {
                sounds.playClick();
                // Pass multiplier to active selection or trigger number
                onSelectBet('color', 'green', mult);
              }}
              className="h-8 px-2.5 rounded-md bg-[#112847] hover:bg-[#193c6b] text-[#8cb6e8] hover:text-white font-mono font-bold text-xs transition-colors cursor-pointer shrink-0 border border-[#1f4677] disabled:opacity-50"
            >
              ×{mult}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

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
    <div className="relative bg-gradient-to-b from-[#152e50] via-[#10243e] to-[#0a182c] border border-[#255085] rounded-2xl p-4 sm:p-5 shadow-[0_12px_40px_rgba(0,0,0,0.45)] space-y-5 relative overflow-hidden select-none text-white backdrop-blur-sm">
      {/* 5XBET Locked Freeze Overlay */}
      {isLocked && (
        <div className="absolute inset-0 bg-[#06101e]/85 backdrop-blur-xs z-20 flex flex-col items-center justify-center p-4">
          <div className="bg-gradient-to-b from-[#1a3860] to-[#0e213b] px-6 py-4 rounded-2xl shadow-2xl border border-rose-500/50 text-center space-y-1.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wider text-rose-400">
              <Lock className="w-4 h-4 animate-bounce" />
              <span>Betting Window Closed · Settling Outcome</span>
            </div>
            <p className="text-xs text-cyan-200">
              Authoritative risk-minimization engine running...
            </p>
          </div>
        </div>
      )}

      {/* Guest Authentication Banner */}
      {!isAuthenticated && (
        <div className="relative bg-gradient-to-r from-[#173a66] via-[#1d4c85] to-[#123157] text-white p-3.5 sm:p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg border border-[#316cb3] overflow-hidden">
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-[#00c8ff]/15 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0099ff] to-[#0055b3] text-white flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(0,153,255,0.4)]">
              <Zap className="w-5 h-5 text-amber-300" />
            </div>
            <div className="text-xs">
              <div className="font-black text-white flex items-center gap-2">
                <span className="text-sm">Sign In to Bet with ₹100 Welcome Credit</span>
                <span className="text-[10px] bg-gradient-to-r from-[#8bc53f] to-[#6ea32f] text-slate-950 font-black px-2 py-0.5 rounded-full uppercase shadow-xs">
                  Free Credit
                </span>
              </div>
              <div className="text-[11px] text-cyan-200 truncate mt-0.5">
                Official 5XBET Arena: Sign in or register to place bets and claim payouts.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => onRequireAuth?.('signin')}
              className="h-8.5 px-3.5 rounded-lg bg-[#1875bb] hover:bg-[#1e8de0] text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center border border-[#3ba1f0]/40"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => onRequireAuth?.('signup')}
              className="h-8.5 px-4 rounded-lg bg-gradient-to-r from-[#8bc53f] to-[#76b031] hover:from-[#9de340] hover:to-[#84c738] active:scale-95 text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-[0_0_12px_rgba(139,197,63,0.4)] flex items-center justify-center"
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
            <span className="w-2.5 h-2.5 rounded-full bg-[#00e5ff] shadow-[0_0_6px_rgba(0,229,255,0.8)]" />
            <span className="text-white text-xs sm:text-sm">1X2 Color Prediction</span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">Commission: 2%</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {/* Green (2.00x) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'green')}
            className="relative p-4 rounded-xl bg-gradient-to-b from-[#0c2e22] via-[#09221a] to-[#071612] hover:from-[#0e3b2c] hover:to-[#0a231a] active:scale-98 border-2 border-emerald-500/60 hover:border-emerald-400 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 group shadow-[0_4px_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_24px_rgba(16,185,129,0.4)]"
          >
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,1)] group-hover:scale-110 transition-transform" />
              <span className="font-black text-base text-white uppercase tracking-tight drop-shadow-sm">Green</span>
            </div>
            <div className="px-3 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/50 text-xs font-mono font-black text-emerald-300 group-hover:text-white group-hover:bg-emerald-500 transition-colors shadow-xs">
              2.00x
            </div>
            <span className="text-[10px] text-emerald-400/80 font-bold">Digits: 1, 3, 7, 9 (+5)</span>
            {getUserBetTotal('color', 'green') > 0 && (
              <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[10px] font-black px-2 py-0.5 rounded-full shadow-[0_0_8px_rgba(139,197,63,0.8)] border border-white/20">
                ₹{getUserBetTotal('color', 'green')}
              </span>
            )}
          </button>

          {/* Violet (4.50x) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'violet')}
            className="relative p-4 rounded-xl bg-gradient-to-b from-[#2b103e] via-[#1f0b2e] to-[#12071c] hover:from-[#37154f] hover:to-[#220d33] active:scale-98 border-2 border-purple-500/60 hover:border-purple-400 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 group shadow-[0_4px_20px_rgba(168,85,247,0.2)] hover:shadow-[0_0_24px_rgba(168,85,247,0.4)]"
          >
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-purple-400 shadow-[0_0_10px_rgba(192,132,252,1)] group-hover:scale-110 transition-transform" />
              <span className="font-black text-base text-white uppercase tracking-tight drop-shadow-sm">Violet</span>
            </div>
            <div className="px-3 py-1 rounded-lg bg-purple-950/80 border border-purple-500/50 text-xs font-mono font-black text-purple-300 group-hover:text-white group-hover:bg-purple-600 transition-colors shadow-xs">
              4.50x
            </div>
            <span className="text-[10px] text-purple-300/80 font-bold">Digits: 0 & 5</span>
            {getUserBetTotal('color', 'violet') > 0 && (
              <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[10px] font-black px-2 py-0.5 rounded-full shadow-[0_0_8px_rgba(139,197,63,0.8)] border border-white/20">
                ₹{getUserBetTotal('color', 'violet')}
              </span>
            )}
          </button>

          {/* Red (2.00x) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('color', 'red')}
            className="relative p-4 rounded-xl bg-gradient-to-b from-[#350d1a] via-[#240811] to-[#14050a] hover:from-[#441223] hover:to-[#2b0a15] active:scale-98 border-2 border-rose-500/60 hover:border-rose-400 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 group shadow-[0_4px_20px_rgba(244,63,94,0.2)] hover:shadow-[0_0_24px_rgba(244,63,94,0.4)]"
          >
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,1)] group-hover:scale-110 transition-transform" />
              <span className="font-black text-base text-white uppercase tracking-tight drop-shadow-sm">Red</span>
            </div>
            <div className="px-3 py-1 rounded-lg bg-rose-950/80 border border-rose-500/50 text-xs font-mono font-black text-rose-300 group-hover:text-white group-hover:bg-rose-600 transition-colors shadow-xs">
              2.00x
            </div>
            <span className="text-[10px] text-rose-400/80 font-bold">Digits: 2, 4, 6, 8 (+0)</span>
            {getUserBetTotal('color', 'red') > 0 && (
              <span className="absolute -top-2 -right-1.5 bg-[#8bc53f] text-[#0a1829] text-[10px] font-black px-2 py-0.5 rounded-full shadow-[0_0_8px_rgba(139,197,63,0.8)] border border-white/20">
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
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
            <span className="text-white text-xs sm:text-sm">Over / Under 4.5 (Big / Small)</span>
          </div>
          <span className="text-[11px] text-amber-300 font-bold font-mono">Odds: 2.00x</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Big (Over 4.5) */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTileClick('size', 'big')}
            className="relative p-3.5 rounded-xl bg-gradient-to-r from-[#0d2a4c] via-[#123661] to-[#0c2442] hover:from-[#11355e] hover:to-[#123969] active:scale-98 border-2 border-[#2b64a8] hover:border-[#00c8ff] flex items-center justify-between px-4 transition-all cursor-pointer disabled:opacity-50 group shadow-[0_4px_16px_rgba(0,102,204,0.2)] hover:shadow-[0_0_20px_rgba(0,200,255,0.3)]"
          >
            <div>
              <div className="font-black text-sm sm:text-base text-white tracking-tight text-left">Over 4.5 (Big)</div>
              <div className="text-[11px] text-cyan-300 font-semibold text-left">Digits: 5, 6, 7, 8, 9</div>
            </div>
            <div className="px-3 py-1 rounded-lg bg-[#07172b] border border-[#214e85] text-xs font-mono font-black text-[#00e5ff] group-hover:text-white group-hover:bg-[#0099ff] transition-colors shadow-xs">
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
            className="relative p-3.5 rounded-xl bg-gradient-to-r from-[#0d2a4c] via-[#123661] to-[#0c2442] hover:from-[#11355e] hover:to-[#123969] active:scale-98 border-2 border-[#2b64a8] hover:border-[#00c8ff] flex items-center justify-between px-4 transition-all cursor-pointer disabled:opacity-50 group shadow-[0_4px_16px_rgba(0,102,204,0.2)] hover:shadow-[0_0_20px_rgba(0,200,255,0.3)]"
          >
            <div>
              <div className="font-black text-sm sm:text-base text-white tracking-tight text-left">Under 4.5 (Small)</div>
              <div className="text-[11px] text-cyan-300 font-semibold text-left">Digits: 0, 1, 2, 3, 4</div>
            </div>
            <div className="px-3 py-1 rounded-lg bg-[#07172b] border border-[#214e85] text-xs font-mono font-black text-[#00e5ff] group-hover:text-white group-hover:bg-[#0099ff] transition-colors shadow-xs">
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
            <span className="w-2.5 h-2.5 rounded-full bg-[#8bc53f] shadow-[0_0_6px_rgba(139,197,63,0.8)]" />
            <span className="text-white text-xs sm:text-sm">Exact Digit Selection</span>
          </div>
          <span className="text-xs font-black text-[#8bc53f] bg-emerald-950/70 border border-emerald-500/40 px-2 py-0.5 rounded-md shadow-[0_0_8px_rgba(16,185,129,0.25)]">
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
                className={`relative py-3.5 px-1.5 rounded-xl border-2 transition-all cursor-pointer disabled:opacity-50 flex flex-col items-center justify-between gap-1.5 shadow-md group ${
                  isZero
                    ? 'bg-gradient-to-b from-[#2a1140] via-[#1c0c2a] to-[#0c182c] border-purple-500/70 hover:border-purple-300 hover:shadow-[0_0_16px_rgba(168,85,247,0.5)]'
                    : isFive
                    ? 'bg-gradient-to-b from-[#113a30] via-[#0c2420] to-[#0c182c] border-emerald-500/70 hover:border-emerald-300 hover:shadow-[0_0_16px_rgba(16,185,129,0.5)]'
                    : isGreen
                    ? 'bg-gradient-to-b from-[#0e3024] to-[#0b1c2e] border-emerald-500/60 hover:border-emerald-300 hover:shadow-[0_0_16px_rgba(16,185,129,0.4)]'
                    : 'bg-gradient-to-b from-[#350f1c] to-[#0b1c2e] border-rose-500/60 hover:border-rose-300 hover:shadow-[0_0_16px_rgba(244,63,94,0.4)]'
                }`}
              >
                <span className="font-black text-xl sm:text-2xl font-mono leading-none text-white group-hover:scale-115 transition-transform drop-shadow-sm">
                  {num}
                </span>

                <span className="text-[10px] font-mono font-black text-cyan-300 px-1.5 py-0.5 rounded bg-[#061220] border border-cyan-500/30 group-hover:bg-[#0099ff] group-hover:text-white transition-colors">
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
      <div className="pt-3 border-t border-[#1f4779] flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={isLocked}
          onClick={handleRandomNumber}
          className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#173d6e] to-[#205294] hover:from-[#1d4b88] hover:to-[#2866b8] text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0 border border-[#3372c2]/50 shadow-md disabled:opacity-50"
        >
          <Dice5 className="w-4 h-4 text-amber-300" />
          <span>Lucky Random Pick</span>
        </button>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-bold text-slate-300 mr-1 hidden sm:inline">Multiplier:</span>
          {[1, 5, 10, 20, 50, 100].map((mult) => (
            <button
              key={mult}
              type="button"
              disabled={isLocked}
              onClick={() => {
                sounds.playClick();
                onSelectBet('color', 'green', mult);
              }}
              className="h-8.5 px-3 rounded-lg bg-[#0a1a2e] hover:bg-[#15345b] text-cyan-300 hover:text-white font-mono font-black text-xs transition-colors cursor-pointer shrink-0 border border-[#214a7a] disabled:opacity-50 shadow-xs"
            >
              ×{mult}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

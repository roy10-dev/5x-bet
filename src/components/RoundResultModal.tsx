import React from 'react';
import { X, Trophy, Frown, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { RoundResult, getNumberColor } from '../game/rules';
import { UserBetRecord } from '../utils/storage';
import { sounds } from '../utils/audio';

interface RoundResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: RoundResult | null;
  userRoundBets: UserBetRecord[];
}

export const RoundResultModal: React.FC<RoundResultModalProps> = ({
  isOpen,
  onClose,
  result,
  userRoundBets,
}) => {
  if (!isOpen || !result) return null;

  const num = result.winningNumber;
  const colorType = getNumberColor(num);

  let ballGradient = '';
  let colorBadge = 'Green';
  let colorBadgeClass = 'bg-emerald-950 text-emerald-300 border-emerald-500/40';

  if (colorType === 'violet-red') {
    ballGradient = 'bg-gradient-to-tr from-purple-600 via-rose-500 to-red-600 border-purple-400';
    colorBadge = 'Violet & Red';
    colorBadgeClass = 'bg-purple-950 text-purple-300 border-purple-500/40';
  } else if (colorType === 'violet-green') {
    ballGradient = 'bg-gradient-to-tr from-purple-600 via-emerald-500 to-teal-500 border-purple-400';
    colorBadge = 'Violet & Green';
    colorBadgeClass = 'bg-purple-950 text-purple-300 border-purple-500/40';
  } else if (colorType === 'green') {
    ballGradient = 'bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-600 border-emerald-400';
    colorBadge = 'Green';
    colorBadgeClass = 'bg-emerald-950 text-emerald-300 border-emerald-500/40';
  } else {
    ballGradient = 'bg-gradient-to-tr from-rose-600 via-red-500 to-red-700 border-rose-400';
    colorBadge = 'Red';
    colorBadgeClass = 'bg-rose-950 text-rose-300 border-rose-500/40';
  }

  // Calculate user total won
  const winningBets = userRoundBets.filter((b) => b.won);
  const totalUserWon = winningBets.reduce((acc, b) => acc + (b.payoutAmount || 0), 0);
  const hasUserBets = userRoundBets.length > 0;
  const userWonAny = totalUserWon > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-sm bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border border-slate-700/80 rounded-3xl p-5 shadow-2xl space-y-4 text-center relative overflow-hidden">
        {/* Glow backdrop */}
        <div
          className={`absolute -top-20 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full blur-3xl pointer-events-none ${
            userWonAny ? 'bg-emerald-500/30' : 'bg-rose-500/20'
          }`}
        />

        {/* Close button */}
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Title */}
        <div className="pt-2">
          <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest font-semibold">
            Round Resolution
          </span>
          <div className="text-sm font-mono font-bold text-amber-300 mt-0.5">
            #{result.roundId}
          </div>
        </div>

        {/* 3D Winning Number Ball */}
        <div className="py-2 flex flex-col items-center justify-center">
          <div
            className={`w-24 h-24 rounded-full ${ballGradient} border-4 flex items-center justify-center shadow-2xl relative overflow-hidden animate-bounce`}
          >
            <div className="absolute top-2 left-4 w-8 h-5 rounded-full bg-white/40 blur-[2px] rotate-[-20deg]" />
            <span className="text-white font-black text-5xl font-mono drop-shadow-lg">
              {num}
            </span>
          </div>

          {/* Outcome Tags */}
          <div className="flex items-center justify-center gap-2 mt-4">
            <span className={`text-xs font-bold px-3 py-1 rounded-full border ${colorBadgeClass}`}>
              {colorBadge}
            </span>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-slate-200 border border-slate-700 uppercase">
              {result.size}
            </span>
          </div>
        </div>

        {/* User result section */}
        {hasUserBets ? (
          <div
            className={`p-3.5 rounded-2xl border ${
              userWonAny
                ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
            }`}
          >
            {userWonAny ? (
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-300">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  CONGRATULATIONS!
                </div>
                <div className="text-2xl font-black font-mono text-emerald-300">
                  +₹{totalUserWon.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-[11px] text-emerald-400/80">
                  Winnings credited to your wallet balance.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                  <Frown className="w-4 h-4 text-rose-400" />
                  Round Completed
                </div>
                <div className="text-xs text-slate-300">
                  No winning bets this round. Better luck next time!
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-400 text-xs">
            Next 60s round is starting now! Place your bets on numbers, colors, or sizes.
          </div>
        )}

        {/* Action Button */}
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onClose();
          }}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs shadow-lg shadow-rose-950/60 border border-rose-400/40 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
        >
          Continue to Next Round
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

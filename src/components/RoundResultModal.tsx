import React from 'react';
import { X, Trophy, ArrowRight } from 'lucide-react';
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

  let colorBadge = 'Green';
  let colorBadgeClass = 'text-emerald-700 bg-emerald-50 border-emerald-200';

  if (colorType === 'violet-red') {
    colorBadge = 'Violet & Red';
    colorBadgeClass = 'text-purple-700 bg-purple-50 border-purple-200';
  } else if (colorType === 'violet-green') {
    colorBadge = 'Violet & Green';
    colorBadgeClass = 'text-teal-700 bg-teal-50 border-teal-200';
  } else if (colorType === 'green') {
    colorBadge = 'Green';
    colorBadgeClass = 'text-emerald-700 bg-emerald-50 border-emerald-200';
  } else {
    colorBadge = 'Red';
    colorBadgeClass = 'text-rose-700 bg-rose-50 border-rose-200';
  }

  const winningBets = userRoundBets.filter((b) => b.won);
  const totalUserWon = winningBets.reduce((acc, b) => acc + (b.payoutAmount || 0), 0);
  const hasUserBets = userRoundBets.length > 0;
  const userWonAny = totalUserWon > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white border border-stone-200 rounded-2xl p-6 shadow-xl space-y-4 text-center relative">
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <div className="text-xs text-stone-400 font-medium uppercase tracking-wider">
            Round Settled
          </div>
          <div className="text-sm font-mono font-bold text-stone-900 mt-0.5">
            Period #{result.roundId}
          </div>
        </div>

        {/* Winning Number Chip */}
        <div className="py-2 flex flex-col items-center justify-center">
          <div className="w-20 h-20 rounded-2xl bg-stone-900 text-white flex items-center justify-center shadow-md">
            <span className="font-mono font-extrabold text-4xl">
              {num}
            </span>
          </div>

          <div className="flex items-center justify-center gap-2 mt-3 text-xs font-semibold">
            <span className={`px-2.5 py-1 rounded-md border ${colorBadgeClass}`}>
              {colorBadge}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 border border-stone-200 font-sans capitalize">
              {result.size}
            </span>
          </div>
        </div>

        {/* User result section */}
        {hasUserBets ? (
          <div
            className={`p-3.5 rounded-xl border text-left ${
              userWonAny
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : 'bg-stone-50 border-stone-200 text-stone-700'
            }`}
          >
            {userWonAny ? (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <Trophy className="w-4 h-4 text-emerald-600" />
                  <span>Winning Round</span>
                </div>
                <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums">
                  +₹{totalUserWon.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-[11px] text-emerald-800">
                  Credited directly to wallet balance.
                </p>
              </div>
            ) : (
              <div className="space-y-0.5 text-xs">
                <div className="font-semibold text-stone-800">
                  Round Settled
                </div>
                <p className="text-stone-500">
                  No winning bets on this period.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-100 text-stone-500 text-xs">
            Next round is currently live. Place your stake on colors, numbers, or sizes.
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onClose();
          }}
          className="w-full h-10 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
        >
          <span>Continue</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

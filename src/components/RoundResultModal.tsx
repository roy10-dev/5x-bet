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
  let colorBadgeClass = 'text-emerald-300 bg-emerald-950/80 border-emerald-500/60 shadow-[0_0_10px_rgba(16,185,129,0.3)]';

  if (colorType === 'violet-red') {
    colorBadge = 'Violet & Red';
    colorBadgeClass = 'text-purple-200 bg-purple-950/80 border-purple-500/60';
  } else if (colorType === 'violet-green') {
    colorBadge = 'Violet & Green';
    colorBadgeClass = 'text-teal-200 bg-teal-950/80 border-teal-500/60';
  } else if (colorType === 'green') {
    colorBadge = 'Green';
    colorBadgeClass = 'text-emerald-300 bg-emerald-950/80 border-emerald-500/60 shadow-[0_0_10px_rgba(16,185,129,0.3)]';
  } else {
    colorBadge = 'Red';
    colorBadgeClass = 'text-rose-300 bg-rose-950/80 border-rose-500/60 shadow-[0_0_10px_rgba(244,63,94,0.3)]';
  }

  const winningBets = userRoundBets.filter((b) => b.won);
  const totalUserWon = winningBets.reduce((acc, b) => acc + (b.payoutAmount || 0), 0);
  const hasUserBets = userRoundBets.length > 0;
  const userWonAny = totalUserWon > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white border-2 border-slate-200/90 dark:bg-[#10243e] dark:border-[#1c406d] rounded-2xl p-6 shadow-2xl space-y-4 text-center relative text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#15325b] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Badge */}
        <div className="space-y-1 pt-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0066cc] dark:bg-[#15325b] dark:text-[#23a8ff] text-[11px] font-bold border border-blue-200 dark:border-[#1c406d] tracking-wider uppercase">
            <Trophy className="w-3.5 h-3.5" />
            <span>Match Outcome Settled</span>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">Period #{result.roundId}</div>
        </div>

        {/* Large Result Digit Card */}
        <div className="py-2 flex flex-col items-center justify-center">
          <div className="w-20 h-20 rounded-2xl bg-slate-900 text-white dark:bg-[#0b192c] border-2 border-slate-700 dark:border-[#1c406d] flex items-center justify-center font-mono font-black text-5xl shadow-lg mb-3">
            {num}
          </div>

          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${colorBadgeClass}`}>
              {colorBadge}
            </span>
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border-slate-300 dark:bg-[#15325b] dark:text-cyan-300 dark:border-[#1c406d] capitalize border">
              {result.size}
            </span>
          </div>
        </div>

        {/* User bet feedback */}
        {hasUserBets && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium ${
              userWonAny
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-500/50 dark:text-emerald-200'
                : 'bg-rose-50 border-rose-300 text-rose-800 dark:bg-rose-950/80 dark:border-rose-500/50 dark:text-rose-200'
            }`}
          >
            {userWonAny ? (
              <div>
                <span className="font-extrabold text-sm block text-emerald-700 dark:text-emerald-300">
                  🎉 Congratulations! Won ₹{totalUserWon.toLocaleString()}
                </span>
                <span className="text-[11px] opacity-90">Payout credited to your wallet balance.</span>
              </div>
            ) : (
              <div>
                <span className="font-bold block text-rose-700 dark:text-rose-300">Better Luck Next Period!</span>
                <span className="text-[11px] opacity-90">Check the next period's live odds to place a bet.</span>
              </div>
            )}
          </div>
        )}

        {/* Action Button */}
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onClose();
          }}
          className="w-full h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] text-slate-950 font-black text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg"
        >
          <span>Continue Betting</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

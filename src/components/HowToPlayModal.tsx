import React from 'react';
import { X, BookOpen, Clock, ShieldAlert, Award, Sparkles } from 'lucide-react';
import { sounds } from '../utils/audio';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-300 text-xs">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Game Rules & Instructions</h3>
              <p className="text-[11px] text-slate-400">WinGo 1-Minute Color Prediction</p>
            </div>
          </div>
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

        {/* 1. Cycle & Freeze Rule */}
        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <Clock className="w-4 h-4 text-rose-400" />
            60-Second Round & 55s Freeze Point
          </div>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            Each round runs for precisely 60 seconds. At the <span className="text-rose-400 font-bold">55-second mark</span>, betting automatically locks (freeze state). The final 5 seconds are reserved for the automated Risk Minimization Engine to calculate payouts.
          </p>
        </div>

        {/* 2. Betting Categories & Multipliers */}
        <div className="space-y-2">
          <h4 className="font-bold text-white text-xs uppercase tracking-wide">
            Payout Multipliers
          </h4>

          <div className="grid grid-cols-1 gap-2">
            {/* Numbers */}
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-bold flex items-center justify-center text-xs shrink-0">
                9x
              </div>
              <div>
                <span className="font-bold text-white">Single Numbers (0 - 9)</span>
                <p className="text-[11px] text-slate-400">
                  Select any exact number from 0 to 9. If your number is drawn, you receive a massive <strong className="text-amber-400">9x multiplier</strong> on your bet!
                </p>
              </div>
            </div>

            {/* Colors */}
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono font-bold flex items-center justify-center text-xs shrink-0">
                2x
              </div>
              <div>
                <span className="font-bold text-white">Colors (Green, Violet, Red)</span>
                <p className="text-[11px] text-slate-400">
                  • <strong>Green (1, 3, 7, 9)</strong>: Pays 2x multiplier.<br />
                  • <strong>Red (2, 4, 6, 8)</strong>: Pays 2x multiplier.<br />
                  • <strong>Violet (0, 5)</strong>: Pays <strong className="text-purple-300">4.5x multiplier</strong>!
                </p>
              </div>
            </div>

            {/* Size */}
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 font-mono font-bold flex items-center justify-center text-xs shrink-0">
                2x
              </div>
              <div>
                <span className="font-bold text-white">Size Pairs (Big & Small)</span>
                <p className="text-[11px] text-slate-400">
                  • <strong>Big</strong>: Numbers 5, 6, 7, 8, 9 (2x payout)<br />
                  • <strong>Small</strong>: Numbers 0, 1, 2, 3, 4 (2x payout)
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. House Risk Minimization Engine */}
        <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/30 space-y-1 text-[11px]">
          <div className="font-bold text-indigo-300 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-indigo-400" />
            Risk Minimization Engine (House Edge)
          </div>
          <p className="text-slate-400 leading-relaxed">
            All user and active participant bets are aggregated across numbers 0-9. The algorithm computes the total points payout liability for each candidate outcome, selecting the result that yields the lowest liability for the house.
          </p>
        </div>

        {/* Close button */}
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onClose();
          }}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-colors cursor-pointer"
        >
          Got It, Let's Play!
        </button>
      </div>
    </div>
  );
};

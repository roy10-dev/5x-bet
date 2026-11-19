import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trophy, ArrowRight, Sparkles, Crown, Flame, CheckCircle2, XCircle } from 'lucide-react';
import { RoundResult, getNumberColor } from '../game/rules';
import { UserBetRecord } from '../utils/storage';
import { sounds } from '../utils/audio';
import { SprinkleCelebration } from './SprinkleCelebration';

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
  const [displayDigit, setDisplayDigit] = useState<number>(0);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [animatedPayout, setAnimatedPayout] = useState<number>(0);
  const winSoundPlayedRef = useRef<string | null>(null);

  const winningBets = userRoundBets.filter((b) => b.won);
  const totalUserWon = winningBets.reduce((acc, b) => acc + (b.payoutAmount || 0), 0);
  const hasUserBets = userRoundBets.length > 0;
  const userWonAny = totalUserWon > 0;

  // Dramatic slot-drum digit roll followed by lock-in reveal
  useEffect(() => {
    if (!isOpen || !result) {
      setIsRevealed(false);
      setAnimatedPayout(0);
      return;
    }

    setIsRevealed(false);
    setAnimatedPayout(0);
    let step = 0;
    const totalTicks = 9;

    const interval = window.setInterval(() => {
      step += 1;
      if (step < totalTicks) {
        setDisplayDigit((prev) => (prev + 3 + Math.floor(Math.random() * 4)) % 10);
      } else {
        window.clearInterval(interval);
        setDisplayDigit(result.winningNumber);
        setIsRevealed(true);
      }
    }, 55);

    return () => window.clearInterval(interval);
  }, [isOpen, result?.roundId, result?.winningNumber]);

  // Animated payout count-up + win audio trigger once revealed
  useEffect(() => {
    if (!isOpen || !result || !isRevealed || !userWonAny) return;

    if (winSoundPlayedRef.current !== result.roundId) {
      winSoundPlayedRef.current = result.roundId;
      sounds.playWin();
    }

    const duration = 700;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedPayout(totalUserWon * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, isRevealed, userWonAny, totalUserWon, result?.roundId]);

  if (!isOpen || !result) return null;

  const num = result.winningNumber;
  const colorType = getNumberColor(num);

  let colorBadge = 'Green';
  let stageGradient = 'from-emerald-600 via-teal-600 to-emerald-800';
  let orbGradient = 'from-emerald-400 via-emerald-500 to-emerald-700';
  let orbRing = 'ring-emerald-400/50 shadow-[0_0_45px_rgba(16,185,129,0.55)]';
  let colorBadgeClass =
    'text-emerald-700 bg-emerald-50 border-emerald-300 dark:text-emerald-300 dark:bg-emerald-950/80 dark:border-emerald-500/60';
  let auraBg = 'bg-emerald-500/25';

  if (colorType === 'violet-red') {
    colorBadge = 'Violet & Red';
    stageGradient = 'from-purple-700 via-fuchsia-700 to-rose-700';
    orbGradient = 'from-purple-500 via-fuchsia-600 to-rose-600';
    orbRing = 'ring-purple-400/50 shadow-[0_0_45px_rgba(168,85,247,0.6)]';
    colorBadgeClass =
      'text-purple-700 bg-purple-50 border-purple-300 dark:text-purple-200 dark:bg-purple-950/80 dark:border-purple-500/60';
    auraBg = 'bg-purple-500/25';
  } else if (colorType === 'violet-green') {
    colorBadge = 'Violet & Green';
    stageGradient = 'from-purple-700 via-indigo-700 to-emerald-700';
    orbGradient = 'from-purple-500 via-teal-500 to-emerald-600';
    orbRing = 'ring-purple-400/50 shadow-[0_0_45px_rgba(139,92,246,0.6)]';
    colorBadgeClass =
      'text-purple-700 bg-purple-50 border-purple-300 dark:text-teal-200 dark:bg-teal-950/80 dark:border-teal-500/60';
    auraBg = 'bg-purple-500/25';
  } else if (colorType === 'red') {
    colorBadge = 'Red';
    stageGradient = 'from-rose-600 via-red-600 to-rose-800';
    orbGradient = 'from-rose-400 via-rose-500 to-red-700';
    orbRing = 'ring-rose-400/50 shadow-[0_0_45px_rgba(244,63,94,0.55)]';
    colorBadgeClass =
      'text-rose-700 bg-rose-50 border-rose-300 dark:text-rose-300 dark:bg-rose-950/80 dark:border-rose-500/60';
    auraBg = 'bg-rose-500/25';
  }

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Match Outcome Settled"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-black/80 backdrop-blur-sm"
      >
        {/* Full-Viewport Sprinkle Celebration on Bet Win */}
        <SprinkleCelebration active={isRevealed && userWonAny} durationMs={4000} />

        <motion.div
          key={result.roundId}
          initial={{ opacity: 0, scale: 0.78, y: 28 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 16 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#0d1f38] border-2 border-slate-200/90 dark:border-[#23497a] shadow-[0_25px_80px_-15px_rgba(15,23,42,0.55)] overflow-hidden text-slate-900 dark:text-white"
        >
          {/* Dramatic Stadium Stage Banner */}
          <div className={`relative px-6 pt-6 pb-8 bg-gradient-to-br ${stageGradient} text-white overflow-hidden`}>
            {/* Rotating Sunburst Rays */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[460px] h-[460px] opacity-25"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, rgba(255,255,255,0.45) 0deg 10deg, transparent 10deg 28deg)',
              }}
            />

            {/* Ambient Stage Glow */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_65%,rgba(255,255,255,0.22),transparent_65%)]" />

            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onClose();
              }}
              aria-label="Close result modal"
              className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-black/25 hover:bg-black/45 text-white/90 hover:text-white flex items-center justify-center transition-colors cursor-pointer backdrop-blur-xs"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header Pill & Period */}
            <div className="relative z-10 flex flex-col items-center text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-black/30 border border-white/25 text-white text-[11px] font-black tracking-widest uppercase shadow-sm backdrop-blur-xs">
                {userWonAny ? (
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Trophy className="w-3.5 h-3.5 text-cyan-300" />
                )}
                <span>{userWonAny && isRevealed ? 'Victory · Outcome Settled' : 'Match Outcome Settled'}</span>
              </div>
              <div className="text-xs font-mono font-semibold text-white/85 tracking-wide">
                Period #{result.roundId}
              </div>
            </div>

            {/* Dramatic 3D Winning Sphere Stage */}
            <div className="relative z-10 mt-5 flex flex-col items-center justify-center">
              <div className="relative flex items-center justify-center">
                {/* Shockwave Halo on Lock-In */}
                {isRevealed && (
                  <>
                    <motion.span
                      initial={{ scale: 0.7, opacity: 0.9 }}
                      animate={{ scale: 2.0, opacity: 0 }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                      className={`absolute w-24 h-24 rounded-full border-2 border-white/80 ${auraBg}`}
                    />
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0.7 }}
                      animate={{ scale: 1.6, opacity: 0 }}
                      transition={{ duration: 1.1, delay: 0.12, ease: 'easeOut' }}
                      className="absolute w-24 h-24 rounded-full border border-amber-300/80"
                    />
                  </>
                )}

                <motion.div
                  key={isRevealed ? 'locked' : 'rolling'}
                  initial={isRevealed ? { scale: 1.38, rotate: -10 } : { scale: 0.95 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                  className={`relative w-24 h-24 rounded-full bg-gradient-to-br ${orbGradient} ring-4 ${orbRing} flex items-center justify-center border-2 border-white/70 select-none`}
                >
                  {/* Glossy specular highlight */}
                  <div className="pointer-events-none absolute top-1.5 left-3 w-10 h-4 rounded-full bg-white/40 blur-[1px] -rotate-12" />
                  <span className="font-mono font-black text-5xl text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] tabular-nums">
                    {displayDigit}
                  </span>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Card Body */}
          <div className="px-6 py-5 space-y-4">
            {/* Result Chips Row */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: isRevealed ? 1 : 0.45, y: 0 }}
              transition={{ duration: 0.25 }}
              className="flex flex-wrap items-center justify-center gap-2"
            >
              <span className={`px-3 py-1 rounded-xl text-xs font-extrabold border shadow-xs ${colorBadgeClass}`}>
                Color: {colorBadge}
              </span>
              <span className="px-3 py-1 rounded-xl text-xs font-extrabold bg-slate-100 text-slate-800 border border-slate-300 dark:bg-[#15325b] dark:text-cyan-300 dark:border-[#244c80] capitalize shadow-xs">
                Size: {result.size} ({num >= 5 ? '5–9' : '0–4'})
              </span>
              {result.totalPool > 0 && (
                <span className="px-3 py-1 rounded-xl text-xs font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-500/40">
                  Pool ₹{result.totalPool.toLocaleString()}
                </span>
              )}
            </motion.div>

            {/* User Bet Settlement Feedback */}
            {hasUserBets ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15, type: 'spring', stiffness: 320, damping: 24 }}
                className="space-y-2.5"
              >
                {userWonAny ? (
                  <div className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-lime-50 to-amber-50 dark:from-emerald-950/90 dark:via-[#0f3833] dark:to-amber-950/60 border-2 border-emerald-400/80 dark:border-emerald-500/70 text-center shadow-lg">
                    <div className="flex items-center justify-center gap-1.5 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase tracking-wider mb-1">
                      <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                      <span>Winner! Payout Credited</span>
                      <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                    </div>
                    <div
                      data-testid="round-win-payout"
                      className="font-mono font-black text-3xl text-emerald-700 dark:text-[#8bc53f] tabular-nums tracking-tight"
                    >
                      +₹{animatedPayout.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <p className="text-[11px] font-semibold text-emerald-800/80 dark:text-emerald-200/80 mt-0.5">
                      {winningBets.length} winning ticket{winningBets.length > 1 ? 's' : ''} settled to your wallet
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-500/50 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-rose-700 dark:text-rose-300 text-sm font-extrabold">
                      <Flame className="w-4 h-4 text-rose-500" />
                      <span>Better Luck Next Period!</span>
                    </div>
                    <p className="text-[11px] text-rose-700/80 dark:text-rose-200/80 mt-0.5">
                      The next 60-second round is open for predictions.
                    </p>
                  </div>
                )}

                {/* Settled Tickets List */}
                <div className="max-h-28 overflow-y-auto space-y-1.5 pr-0.5">
                  {userRoundBets.map((bet) => (
                    <div
                      key={bet.id}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#132b4d] border border-slate-200 dark:border-[#1f4273] text-xs"
                    >
                      <div className="flex items-center gap-2">
                        {bet.won ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                        )}
                        <span className="font-bold capitalize text-slate-800 dark:text-slate-100">
                          {bet.category}: {String(bet.target)}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          (₹{bet.amount})
                        </span>
                      </div>
                      <span
                        className={`font-mono font-extrabold ${
                          bet.won
                            ? 'text-emerald-600 dark:text-[#8bc53f]'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {bet.won
                          ? `+₹${(bet.payoutAmount || 0).toFixed(2)}`
                          : `-₹${bet.amount.toFixed(0)}`}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#132b4d] border border-slate-200 dark:border-[#1f4273] text-center text-xs text-slate-600 dark:text-slate-300">
                Round settled cleanly by the authoritative 60s engine. Place a bet on the next period to win up to <strong className="text-slate-900 dark:text-white">9.00x</strong>!
              </div>
            )}

            {/* Action Button */}
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onClose();
              }}
              className="w-full h-12 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] active:scale-[0.99] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
            >
              <span>Continue Betting</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

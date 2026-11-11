import React from 'react';
import { HelpCircle, Clock, Lock, Flame } from 'lucide-react';
import { RoundResult, getNumberColor } from '../game/rules';

interface RoundTimerCardProps {
  currentRoundId: string;
  secondsRemaining: number;
  isLocked: boolean;
  recentResults: RoundResult[];
  activeParticipants: number;
  totalRoundPool: number;
  onOpenHowToPlay: () => void;
  activeGameMode: string;
  onChangeGameMode: (mode: string) => void;
}

export const RoundTimerCard: React.FC<RoundTimerCardProps> = ({
  currentRoundId,
  secondsRemaining,
  isLocked,
  recentResults,
  activeParticipants,
  totalRoundPool,
  onOpenHowToPlay,
  activeGameMode,
  onChangeGameMode,
}) => {
  const modes = [
    { id: '30s', label: '30s Ultra' },
    { id: '1m', label: '1m Match' },
    { id: '3m', label: '3m Classic' },
    { id: '5m', label: '5m High Roller' },
  ];

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const renderOutcomeChip = (item: RoundResult) => {
    const num = item.winningNumber;
    const colorType = getNumberColor(num);

    let badgeClass = 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-[#15325b] dark:text-white dark:border-[#27538d]';
    if (colorType === 'green') {
      badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-400 shadow-xs dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-500/60';
    } else if (colorType === 'red') {
      badgeClass = 'bg-rose-100 text-rose-800 border-rose-400 shadow-xs dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-500/60';
    } else if (colorType === 'violet-red') {
      badgeClass = 'bg-purple-100 text-purple-800 border-purple-400 dark:bg-purple-950/80 dark:text-purple-200 dark:border-purple-500/60';
    } else if (colorType === 'violet-green') {
      badgeClass = 'bg-teal-100 text-teal-800 border-teal-400 dark:bg-teal-950/80 dark:text-teal-200 dark:border-teal-500/60';
    }

    return (
      <div
        key={item.roundId}
        title={`Round ${item.roundId}: ${num} (${item.size}, ${item.color})`}
        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border ${badgeClass} flex items-center justify-center font-mono font-black text-xs sm:text-sm select-none transition-transform hover:scale-110 shadow-xs`}
      >
        {num}
      </div>
    );
  };

  return (
    <div className="relative bg-white border-2 border-slate-200/90 shadow-[0_8px_30px_rgba(0,30,80,0.06)] rounded-2xl p-4 sm:p-5 space-y-4 text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:via-[#10243e] dark:to-[#0a182c] dark:border-[#255085] dark:text-white overflow-hidden">
      {/* Top Header: 5XBET Match Arena Header + Mode Switcher */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#214775]">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-600 shadow-sm"></span>
          </span>
          <span className="font-black text-sm sm:text-base tracking-wide uppercase flex items-center gap-2">
            <span className="tracking-tight text-slate-900 dark:text-white">WinGo Live Match</span>
            <span className="bg-blue-50 text-blue-600 border border-blue-200 dark:bg-gradient-to-r dark:from-[#0099ff]/30 dark:to-[#00e5ff]/20 dark:text-[#00e5ff] text-[10px] font-extrabold px-2 py-0.5 rounded-full dark:border-[#00c8ff]/40">
              OFFICIAL ARENA
            </span>
          </span>
        </div>

        {/* Game Mode Selector */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#091526] p-1 rounded-xl border border-slate-200 dark:border-[#1b3d68] text-xs shadow-inner">
          {modes.map((mode) => {
            const isActive = activeGameMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeGameMode(mode.id)}
                className={`px-3 py-1.5 rounded-lg font-black text-[11px] sm:text-xs transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0099ff] to-[#0077cc] text-white shadow-md border border-[#00c8ff]/50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-[#152e50]'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scoreboard: Period Info & Big 5XBET Digital Match Timer */}
      <div className="relative grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        {/* Left Col (5 cols): Match Period & Outcomes */}
        <div className="sm:col-span-5 space-y-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">Period</span>
            <span className="font-mono font-black text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg tracking-wider shadow-inner text-xs sm:text-sm dark:text-cyan-300 dark:bg-[#091526] dark:border-[#214775]">
              #{currentRoundId}
            </span>
          </div>

          <div>
            <div className="text-[11px] font-black text-amber-600 dark:text-amber-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]" />
              <span>Recent Winning Digits</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {recentResults.slice(0, 7).map(renderOutcomeChip)}
            </div>
          </div>
        </div>

        {/* Right Col (7 cols): Digital Stadium Countdown Clock */}
        <div className="sm:col-span-7 bg-[#0a192f] rounded-xl p-3.5 sm:p-4 border border-[#1b3b64] text-white flex flex-col justify-between space-y-2.5 shadow-[inset_0_2px_12px_rgba(0,0,0,0.6)]">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="flex items-center gap-1.5 font-bold text-slate-200">
              <Clock className="w-3.5 h-3.5 text-[#00e5ff] animate-pulse" />
              <span className="tracking-wide">BETTING COUNTDOWN</span>
            </span>
            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="text-[#00e5ff] hover:text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Game Rules</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span
                className={`font-mono text-4xl sm:text-5xl font-black tracking-tight tabular-nums transition-colors ${
                  isLocked
                    ? 'text-rose-400 animate-pulse drop-shadow-[0_0_15px_rgba(244,63,94,0.6)]'
                    : secondsRemaining <= 10
                    ? 'text-amber-400 animate-pulse drop-shadow-[0_0_15px_rgba(251,191,36,0.6)]'
                    : 'text-white drop-shadow-[0_0_18px_rgba(0,200,255,0.4)]'
                }`}
              >
                {formattedTime}
              </span>
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-black/40 border border-white/10">
                {isLocked ? (
                  <span className="text-rose-400 font-extrabold">FROZEN</span>
                ) : (
                  <span className="text-emerald-400 font-extrabold">OPEN</span>
                )}
              </span>
            </div>

            {isLocked ? (
              <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-950/90 border border-rose-500/70 text-rose-300 text-xs font-black shadow-[0_0_14px_rgba(244,63,94,0.4)]">
                <Lock className="w-4 h-4 text-rose-400" />
                <span>ODDS FROZEN</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-950/90 border border-emerald-500/70 text-emerald-300 text-xs font-black shadow-[0_0_14px_rgba(16,185,129,0.3)]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_rgba(52,211,153,1)]"></span>
                <span>ACCEPTING BETS</span>
              </div>
            )}
          </div>

          {/* Glowing Animated Progress Bar */}
          <div className="w-full bg-[#10233b] h-2 rounded-full overflow-hidden p-0.5 border border-[#1b3a63]">
            <div
              className={`h-full rounded-full transition-all duration-1000 shadow-sm ${
                isLocked
                  ? 'bg-rose-500'
                  : secondsRemaining <= 10
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                  : 'bg-gradient-to-r from-[#0099ff] via-[#00e5ff] to-[#8bc53f]'
              }`}
              style={{ width: `${(secondsRemaining / 60) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Match Statistics Footer: High-Visibility Live Stats */}
      <div className="relative pt-3 border-t border-slate-200 dark:border-[#1d406b] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <span className="text-slate-500 dark:text-slate-400 font-semibold">Active Bettors:</span>
          <span className="font-mono font-black text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded dark:text-white dark:bg-[#0a182c] dark:border-[#1d406b] tabular-nums">
            {activeParticipants.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-500 dark:text-slate-400 font-semibold">Live Round Pool:</span>
          <span className="font-mono font-black text-emerald-700 bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded dark:text-[#8bc53f] dark:bg-emerald-950/60 dark:border-emerald-500/40 tabular-nums">
            ₹{totalRoundPool.toLocaleString()}
          </span>
        </div>
        <div className="hidden md:flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Engine:</span>
          <span className="text-blue-600 dark:text-[#00e5ff] font-bold">Authoritative 60s Sync</span>
        </div>
      </div>
    </div>
  );
};

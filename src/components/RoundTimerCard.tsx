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

    let badgeClass = 'bg-[#15325b] text-white border-[#27538d]';
    if (colorType === 'green') {
      badgeClass = 'bg-emerald-950/80 text-emerald-300 border-emerald-500/60 shadow-[0_0_8px_rgba(16,185,129,0.25)]';
    } else if (colorType === 'red') {
      badgeClass = 'bg-rose-950/80 text-rose-300 border-rose-500/60 shadow-[0_0_8px_rgba(244,63,94,0.25)]';
    } else if (colorType === 'violet-red') {
      badgeClass = 'bg-purple-950/80 text-purple-200 border-purple-500/60';
    } else if (colorType === 'violet-green') {
      badgeClass = 'bg-teal-950/80 text-teal-200 border-teal-500/60';
    }

    return (
      <div
        key={item.roundId}
        title={`Round ${item.roundId}: ${num} (${item.size}, ${item.color})`}
        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border ${badgeClass} flex items-center justify-center font-mono font-black text-xs sm:text-sm select-none transition-transform hover:scale-110`}
      >
        {num}
      </div>
    );
  };

  return (
    <div className="bg-[#1c385c] border border-[#2c5484] rounded-2xl p-4 sm:p-5 shadow-lg space-y-4 text-white">
      {/* Top Header: 5XBET Match Arena Header + Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2c5484]">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </span>
          <span className="font-extrabold text-sm sm:text-base tracking-wide uppercase text-white flex items-center gap-1.5">
            <span>WinGo 1M Live Match</span>
            <span className="bg-[#0099ff]/20 text-[#00c8ff] text-[10px] font-bold px-1.5 py-0.5 rounded border border-[#0099ff]/40">
              OFFICIAL ARENA
            </span>
          </span>
        </div>

        {/* Game Mode Pills */}
        <div className="flex items-center gap-1 bg-[#142844] p-1 rounded-xl border border-[#254a75] text-xs">
          {modes.map((mode) => {
            const isActive = activeGameMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeGameMode(mode.id)}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] sm:text-xs transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0099ff] text-white shadow-[0_0_12px_rgba(0,153,255,0.4)]'
                    : 'text-slate-300 hover:text-white hover:bg-[#204066]'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scoreboard: Period Info & Big 5XBET Digital Match Timer */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        {/* Left Col (5 cols): Match Period & Outcomes */}
        <div className="sm:col-span-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="text-slate-300 font-medium">Match Period</span>
            <span className="font-mono font-bold text-white bg-[#142844] px-2 py-0.5 rounded border border-[#254a75] tracking-wider">
              #{currentRoundId}
            </span>
          </div>

          <div>
            <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>Last 7 Match Outcomes</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {recentResults.slice(0, 7).map(renderOutcomeChip)}
            </div>
          </div>
        </div>

        {/* Right Col (7 cols): Digital Countdown Clock */}
        <div className="sm:col-span-7 bg-[#142844] rounded-xl p-3 sm:p-4 border border-[#254a75] flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5 text-[#00c8ff]" />
              <span>Betting Window Countdown</span>
            </span>
            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="text-slate-300 hover:text-[#00c8ff] text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <HelpCircle className="w-3 h-3" />
              <span>Market Rules</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <span
                className={`font-mono text-3xl sm:text-4xl font-black tracking-tight tabular-nums transition-colors ${
                  isLocked ? 'text-rose-400 animate-pulse' : 'text-white'
                }`}
              >
                {formattedTime}
              </span>
              <span className="text-[11px] font-mono text-slate-400 uppercase">
                {isLocked ? 'Closed' : 'Open'}
              </span>
            </div>

            {isLocked ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/80 border border-rose-500/60 text-rose-300 text-xs font-bold shadow-[0_0_10px_rgba(244,63,94,0.3)]">
                <Lock className="w-3.5 h-3.5 text-rose-400" />
                <span>ODDS FROZEN</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>ACCEPTING BETS</span>
              </div>
            )}
          </div>

          {/* Progress bar */}
          <div className="w-full bg-[#15325b] h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 ${
                isLocked ? 'bg-rose-500' : 'bg-gradient-to-r from-[#0099ff] to-[#8bc53f]'
              }`}
              style={{ width: `${(secondsRemaining / 60) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Match Statistics Footer */}
      <div className="pt-2.5 border-t border-[#1c406d]/80 flex flex-wrap items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span>Active Bettors in Arena:</span>
          <span className="font-mono font-bold text-white tabular-nums">
            {activeParticipants.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span>Live Round Pool:</span>
          <span className="font-mono font-bold text-[#8bc53f] tabular-nums">
            ₹{totalRoundPool.toLocaleString()}
          </span>
        </div>
        <div className="hidden md:flex items-center gap-1 text-[11px] text-slate-400">
          <span>Server Engine:</span>
          <span className="text-[#23a8ff] font-semibold">Authoritative 60s Sync</span>
        </div>
      </div>
    </div>
  );
};

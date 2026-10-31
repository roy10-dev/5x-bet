import React from 'react';
import { HelpCircle, Clock, Users, Coins, AlertTriangle, ShieldCheck } from 'lucide-react';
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
    { id: '30s', label: 'WinGo 30s', duration: '30s' },
    { id: '1m', label: 'WinGo 1 Min', duration: '60s' },
    { id: '3m', label: 'WinGo 3 Min', duration: '3m' },
    { id: '5m', label: 'WinGo 5 Min', duration: '5m' },
  ];

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const m1 = Math.floor(minutes / 10);
  const m2 = minutes % 10;
  const s1 = Math.floor(seconds / 10);
  const s2 = seconds % 10;

  // Render recent ball item
  const renderMiniBall = (item: RoundResult) => {
    const num = item.winningNumber;
    const colorType = getNumberColor(num);

    let bgStyle = 'bg-slate-700';
    if (colorType === 'green') {
      bgStyle = 'bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-emerald-500/40';
    } else if (colorType === 'red') {
      bgStyle = 'bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/40';
    } else if (colorType === 'violet-red') {
      // Split 0: Violet and Red
      bgStyle = 'bg-gradient-to-br from-purple-500 via-rose-500 to-red-600 shadow-purple-500/40';
    } else if (colorType === 'violet-green') {
      // Split 5: Violet and Green
      bgStyle = 'bg-gradient-to-br from-purple-500 via-emerald-500 to-teal-600 shadow-purple-500/40';
    }

    return (
      <div
        key={item.roundId}
        title={`Round ${item.roundId}: Number ${num}`}
        className={`w-6 h-6 rounded-full ${bgStyle} flex items-center justify-center text-white font-black text-xs shadow-sm border border-white/20`}
      >
        {num}
      </div>
    );
  };

  return (
    <div className="space-y-2.5">
      {/* Game Mode Selector Bar */}
      <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-900/90 rounded-2xl border border-slate-800">
        {modes.map((mode) => {
          const isActive = activeGameMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChangeGameMode(mode.id)}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-md shadow-rose-600/30 font-bold border border-rose-400/40'
                  : 'bg-slate-800/40 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <div className="relative mb-1">
                <Clock className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {isActive && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-ping" />
                )}
              </div>
              <span className="text-[11px] leading-tight font-medium text-center">
                {mode.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Timer & Game Status Card */}
      <div
        className={`relative overflow-hidden rounded-2xl border transition-all duration-300 p-4 ${
          isLocked
            ? 'bg-gradient-to-br from-[#1d1016] via-[#160e15] to-[#0f1422] border-rose-500/70 shadow-lg shadow-rose-950/50'
            : 'bg-gradient-to-br from-[#121927] via-[#0f172a] to-[#0d131f] border-slate-700/60 shadow-xl'
        }`}
      >
        {/* Glow overlay */}
        <div
          className={`absolute -right-20 -top-20 w-52 h-52 rounded-full blur-3xl pointer-events-none transition-opacity ${
            isLocked ? 'bg-rose-600/25' : 'bg-indigo-600/15'
          }`}
        />

        {/* Lock warning banner when 5s or less */}
        {isLocked && (
          <div className="mb-3 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/50 flex items-center justify-between text-rose-300 text-xs font-semibold animate-pulse">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              BETTING CLOSED (55s Freeze)
            </span>
            <span className="font-mono text-rose-200">
              Risk Engine Resolving...
            </span>
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          {/* Left Column: Game Info & Recent Outcome Balls */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenHowToPlay}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-medium border border-slate-700 cursor-pointer transition-colors"
              >
                <HelpCircle className="w-3 h-3 text-amber-400" />
                How to play
              </button>
              <span className="text-[11px] font-semibold text-rose-400 bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-800/40">
                WinGo 1Min
              </span>
            </div>

            <div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                Recent Outcomes
              </div>
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {recentResults.slice(0, 5).map(renderMiniBall)}
              </div>
            </div>

            {/* Round ID Badge */}
            <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
              <span>Period:</span>
              <span className="text-amber-300 font-bold tracking-wider">
                #{currentRoundId}
              </span>
            </div>
          </div>

          {/* Right Column: Digital Flip-Counter Clock */}
          <div className="flex flex-col items-end">
            <div className="text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-rose-400" />
              Time remaining
            </div>

            {/* Flip Digit Display */}
            <div className="flex items-center gap-1 select-none">
              <div className="flex gap-0.5">
                <span className="w-6 h-8 rounded-md bg-slate-900 border border-slate-700/80 text-white font-mono font-bold text-lg flex items-center justify-center shadow-inner">
                  {m1}
                </span>
                <span className="w-6 h-8 rounded-md bg-slate-900 border border-slate-700/80 text-white font-mono font-bold text-lg flex items-center justify-center shadow-inner">
                  {m2}
                </span>
              </div>

              <span className="text-slate-500 font-bold text-lg px-0.5 animate-pulse">:</span>

              <div className="flex gap-0.5">
                <span
                  className={`w-6 h-8 rounded-md border font-mono font-bold text-lg flex items-center justify-center shadow-inner transition-colors ${
                    isLocked
                      ? 'bg-rose-950/80 border-rose-500 text-rose-300 animate-pulse'
                      : 'bg-slate-900 border-slate-700/80 text-white'
                  }`}
                >
                  {s1}
                </span>
                <span
                  className={`w-6 h-8 rounded-md border font-mono font-bold text-lg flex items-center justify-center shadow-inner transition-colors ${
                    isLocked
                      ? 'bg-rose-950/80 border-rose-500 text-rose-300 animate-pulse'
                      : 'bg-slate-900 border-slate-700/80 text-white'
                  }`}
                >
                  {s2}
                </span>
              </div>
            </div>

            {/* Round Time Progress Bar */}
            <div className="w-28 h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden border border-slate-700/40">
              <div
                className={`h-full transition-all duration-1000 ${
                  isLocked ? 'bg-rose-500' : 'bg-gradient-to-r from-emerald-500 to-amber-400'
                }`}
                style={{ width: `${(secondsRemaining / 60) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Live participants and pool ticker */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span>Active Bettors:</span>
            <span className="font-semibold text-slate-200 font-mono">
              {activeParticipants.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>Round Pool:</span>
            <span className="font-semibold text-amber-300 font-mono">
              ₹{totalRoundPool.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

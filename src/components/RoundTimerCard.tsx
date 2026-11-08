import React from 'react';
import { HelpCircle, Clock, Lock } from 'lucide-react';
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
    { id: '30s', label: '30s' },
    { id: '1m', label: '1 Min' },
    { id: '3m', label: '3 Min' },
    { id: '5m', label: '5 Min' },
  ];

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const renderOutcomeChip = (item: RoundResult) => {
    const num = item.winningNumber;
    const colorType = getNumberColor(num);

    let badgeClass = 'bg-stone-100 text-stone-800 border-stone-200';
    if (colorType === 'green') {
      badgeClass = 'bg-emerald-50 text-emerald-800 border-emerald-200';
    } else if (colorType === 'red') {
      badgeClass = 'bg-rose-50 text-rose-800 border-rose-200';
    } else if (colorType === 'violet-red') {
      badgeClass = 'bg-purple-50 text-purple-800 border-purple-200';
    } else if (colorType === 'violet-green') {
      badgeClass = 'bg-teal-50 text-teal-800 border-teal-200';
    }

    return (
      <div
        key={item.roundId}
        title={`Round ${item.roundId}: ${num} (${item.size}, ${item.color})`}
        className={`w-7 h-7 rounded-lg border ${badgeClass} flex items-center justify-center font-mono font-bold text-xs shadow-2xs select-none`}
      >
        {num}
      </div>
    );
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs space-y-4">
      {/* Top Bar: Game Mode Tabs & How To Play Link */}
      <div className="flex items-center justify-between gap-3">
        {/* Segmented Mode Selector */}
        <div className="inline-flex items-center p-1 rounded-xl bg-stone-100 border border-stone-200/70 text-xs">
          {modes.map((mode) => {
            const isActive = activeGameMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeGameMode(mode.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        {/* How to Play secondary button */}
        <button
          type="button"
          onClick={onOpenHowToPlay}
          className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-900 font-medium transition-colors cursor-pointer py-1 px-2 rounded-lg hover:bg-stone-100"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Rules</span>
        </button>
      </div>

      {/* Main Countdown & Round Information Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1 border-t border-stone-100">
        {/* Left Column: Round Period & Recent History */}
        <div className="space-y-2">
          <div className="text-xs text-stone-500 flex items-center gap-2">
            <span>Period</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-bold text-stone-900 tracking-wider">
              #{currentRoundId}
            </span>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider mb-1.5">
              Recent Outcomes
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {recentResults.slice(0, 7).map(renderOutcomeChip)}
            </div>
          </div>
        </div>

        {/* Right Column: Timer & Freeze State */}
        <div className="sm:text-right space-y-1.5 sm:border-l sm:border-stone-100 sm:pl-6">
          <div className="text-xs text-stone-500 flex items-center sm:justify-end gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-stone-400" />
            <span>Time Remaining</span>
          </div>

          {/* Large, High-Legibility Digital Timer */}
          <div className="flex items-center sm:justify-end gap-2">
            <span
              className={`font-mono text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums transition-colors ${
                isLocked ? 'text-rose-600' : 'text-stone-900'
              }`}
            >
              {formattedTime}
            </span>

            {isLocked && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <Lock className="w-3 h-3 text-rose-600" />
                Locked
              </span>
            )}
          </div>

          {/* Progress track */}
          <div className="w-full bg-stone-100 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 ${
                isLocked ? 'bg-rose-500' : 'bg-stone-900'
              }`}
              style={{ width: `${(secondsRemaining / 60) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quiet Metadata Footer */}
      <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
        <div className="flex items-center gap-2">
          <span>Active Players</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-semibold text-stone-800 tabular-nums">
            {activeParticipants.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span>Round Pool</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-semibold text-stone-800 tabular-nums">
            ₹{totalRoundPool.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
};

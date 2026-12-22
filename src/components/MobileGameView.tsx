import React, { useState } from 'react';
import {
  Clock,
  Lock,
  HelpCircle,
  Dice5,
  Flame,
  Zap,
} from 'lucide-react';
import { BetCategory, BetTarget, RoundResult, Bet, getNumberColor } from '../game/rules';
import { UserBetRecord } from '../utils/storage';
import {
  formatBetSelection,
  getBetNetProfit,
  getBetPayout,
  getBetPeriodId,
  getBetStake,
  normalizeBetStatus,
} from '../utils/ledger';
import { sounds } from '../utils/audio';

interface MobileGameViewProps {
  currentRoundId: string;
  secondsRemaining: number;
  isLocked: boolean;
  recentResults: RoundResult[];
  activeParticipants: number;
  totalRoundPool: number;
  activeGameMode: string;
  onChangeGameMode: (mode: string) => void;
  onOpenHowToPlay: () => void;
  onSelectBet: (category: BetCategory, target: BetTarget, presetMultiplier?: number) => void;
  userActiveBets: Bet[];
  history: RoundResult[];
  userBets: UserBetRecord[];
  walletBalance: number;
  isAuthenticated?: boolean;
  onRequireAuth?: (initialTab?: 'signin' | 'signup') => void;
}

export const MobileGameView: React.FC<MobileGameViewProps> = ({
  currentRoundId,
  secondsRemaining,
  isLocked,
  recentResults,
  activeParticipants,
  totalRoundPool,
  activeGameMode,
  onChangeGameMode,
  onOpenHowToPlay,
  onSelectBet,
  userActiveBets,
  history,
  userBets,
  walletBalance,
  isAuthenticated = false,
  onRequireAuth,
}) => {
  const [activeTab, setActiveTab] = useState<'history' | 'chart' | 'mybets'>('history');

  const modes = [
    { id: '30s', label: '30s' },
    { id: '1m', label: '1m' },
    { id: '3m', label: '3m' },
    { id: '5m', label: '5m' },
  ];

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const getUserBetTotal = (category: BetCategory, target: BetTarget): number => {
    return userActiveBets
      .filter((b) => b.category === category && String(b.target) === String(target))
      .reduce((sum, b) => sum + b.amount, 0);
  };

  const handleTileClick = (category: BetCategory, target: BetTarget) => {
    if (!isAuthenticated) {
      sounds.playClick();
      onRequireAuth?.();
      return;
    }
    if (isLocked) {
      sounds.playFreezeWarning();
      return;
    }
    sounds.playClick();
    onSelectBet(category, target);
  };

  const handleRandom = () => {
    if (!isAuthenticated) {
      sounds.playClick();
      onRequireAuth?.();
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

  const renderColorDot = (color: RoundResult['color']) => {
    if (color === 'green') return <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block shrink-0 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />;
    if (color === 'red') return <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block shrink-0 shadow-[0_0_6px_rgba(244,63,94,0.5)]" />;
    if (color === 'violet') return <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block shrink-0" />;
    if (color === 'violet-green') {
      return (
        <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-purple-500 to-emerald-500 inline-block shrink-0" />
      );
    }
    return (
      <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-purple-500 to-rose-500 inline-block shrink-0" />
    );
  };

  return (
    <div className="space-y-3.5 pb-24 select-none text-slate-900 dark:text-white">
      {/* 1. 1xlite Mobile Match Header Bar */}
      <div className="flex items-center justify-between gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-xs dark:bg-[#10243e] dark:border-[#1c406d]">
        <div className="flex items-center gap-1 flex-1">
          {modes.map((mode) => {
            const isActive = activeGameMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onChangeGameMode(mode.id);
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold text-center transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0099ff] text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onOpenHowToPlay}
          title="Market Rules"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#15325b] cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      {/* 2. 5XBET Match Station Scoreboard Card */}
      <div className="relative bg-white border-2 border-slate-200/90 shadow-[0_8px_30px_rgba(0,30,80,0.06)] rounded-2xl p-4 overflow-hidden text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:via-[#10243e] dark:to-[#0a182c] dark:border-[#255085] dark:text-white">
        {/* Subtle freeze indicator badge */}
        {isLocked && (
          <div className="absolute top-0 right-0 left-0 bg-rose-600 text-white text-[10px] font-black py-0.5 text-center tracking-wider uppercase animate-pulse shadow-md">
            MARKET FROZEN (COMPUTING RESULT)
          </div>
        )}

        <div className="flex items-center justify-between pt-1 pb-3 border-b border-slate-200 dark:border-[#214775]">
          <div>
            <div className="text-[11px] text-blue-600 dark:text-cyan-300 font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span className="uppercase tracking-wide">LIVE WINGO 1M</span>
            </div>
            <div className="text-base font-black font-mono text-slate-900 dark:text-white tracking-wider mt-0.5">
              #{currentRoundId}
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] text-slate-500 dark:text-slate-300 font-bold uppercase tracking-wider">COUNTDOWN</div>
            <div
              className={`text-3xl font-black font-mono tracking-tight tabular-nums ${
                isLocked
                  ? 'text-rose-600 dark:text-rose-400 animate-pulse'
                  : secondsRemaining <= 10
                  ? 'text-amber-600 dark:text-amber-400 animate-pulse'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Recent outcomes strip */}
        <div className="pt-3 flex items-center justify-between">
          <div className="text-[10px] font-black text-amber-600 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>RECENT:</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {recentResults.slice(0, 6).map((item) => {
              const colorType = getNumberColor(item.winningNumber);
              let chipBg = 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-[#15325b] dark:text-white dark:border-[#27538d]';
              if (colorType === 'green') chipBg = 'bg-emerald-100 text-emerald-800 border-emerald-400 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-500/70';
              if (colorType === 'red') chipBg = 'bg-rose-100 text-rose-800 border-rose-400 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-500/70';
              if (colorType === 'violet-red') chipBg = 'bg-purple-100 text-purple-800 border-purple-400 dark:bg-purple-950 dark:text-purple-200 dark:border-purple-500/70';
              if (colorType === 'violet-green') chipBg = 'bg-teal-100 text-teal-800 border-teal-400 dark:bg-teal-950 dark:text-teal-200 dark:border-teal-500/70';

              return (
                <div
                  key={item.roundId}
                  className={`w-7 h-7 rounded-lg border ${chipBg} flex items-center justify-center font-mono font-black text-xs shrink-0 shadow-xs`}
                >
                  {item.winningNumber}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. 5XBET Mobile Sports Odds Grid */}
      <div className="bg-white border-2 border-slate-200/90 shadow-[0_8px_30px_rgba(0,30,80,0.06)] rounded-2xl p-4 space-y-4 relative text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:via-[#10243e] dark:to-[#0a182c] dark:border-[#255085] dark:text-white">
        {/* Mobile Guest Auth Callout */}
        {!isAuthenticated && (
          <div className="bg-blue-50 border border-blue-200 text-slate-900 dark:bg-gradient-to-r dark:from-[#173a66] dark:to-[#123157] dark:border-[#2c5484] dark:text-white p-3 rounded-xl flex items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0099ff] to-[#0055b3] flex items-center justify-center shrink-0 shadow-xs text-white">
                <Lock className="w-4 h-4 text-white" />
              </div>
              <div className="text-[11px] leading-tight">
                <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
                  <span>Sign In to Bet</span>
                  <span className="text-[9px] bg-[#8bc53f] text-slate-950 font-black px-1.5 py-0.2 rounded uppercase">₹100 Bonus</span>
                </div>
                <div className="text-slate-500 dark:text-cyan-200 text-[10px] truncate mt-0.5">
                  Official 5XBET Arena
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onRequireAuth?.('signin')}
                className="px-3 py-1.5 rounded-lg bg-[#1875bb] hover:bg-[#1e8de0] active:scale-95 text-white font-black text-xs whitespace-nowrap transition-transform cursor-pointer shadow-xs"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => onRequireAuth?.('signup')}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#8bc53f] to-[#71a62d] hover:from-[#9de340] active:scale-95 text-slate-950 font-black text-xs whitespace-nowrap transition-transform cursor-pointer shadow-xs"
              >
                Register
              </button>
            </div>
          </div>
        )}

        {/* 1X2 COLOR MARKET */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
            <span>1X2 Color Market</span>
            <span className="font-mono text-blue-600 dark:text-cyan-400 text-[10px]">DECIMAL ODDS</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTileClick('color', 'green')}
              className="relative h-14 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-extrabold text-xs flex flex-col items-center justify-center shadow-sm transition-all cursor-pointer disabled:opacity-40 border border-emerald-500"
            >
              <span className="text-xs font-black uppercase tracking-wider">Green</span>
              <span className="text-xs font-mono font-black text-white bg-black/20 px-2 py-0.5 rounded mt-0.5 border border-white/20">
                2.00
              </span>
              {getUserBetTotal('color', 'green') > 0 && (
                <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-slate-950 text-[9px] font-black px-1.5 rounded-sm">
                  ₹{getUserBetTotal('color', 'green')}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTileClick('color', 'violet')}
              className="relative h-14 rounded-xl bg-gradient-to-b from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white font-extrabold text-xs flex flex-col items-center justify-center shadow-sm transition-all cursor-pointer disabled:opacity-40 border border-purple-500"
            >
              <span className="text-xs font-black uppercase tracking-wider">Violet</span>
              <span className="text-xs font-mono font-black text-white bg-black/20 px-2 py-0.5 rounded mt-0.5 border border-white/20">
                4.50
              </span>
              {getUserBetTotal('color', 'violet') > 0 && (
                <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-slate-950 text-[9px] font-black px-1.5 rounded-sm">
                  ₹{getUserBetTotal('color', 'violet')}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTileClick('color', 'red')}
              className="relative h-14 rounded-xl bg-gradient-to-b from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-extrabold text-xs flex flex-col items-center justify-center shadow-sm transition-all cursor-pointer disabled:opacity-40 border border-rose-500"
            >
              <span className="text-xs font-black uppercase tracking-wider">Red</span>
              <span className="text-xs font-mono font-black text-white bg-black/20 px-2 py-0.5 rounded mt-0.5 border border-white/20">
                2.00
              </span>
              {getUserBetTotal('color', 'red') > 0 && (
                <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-slate-950 text-[9px] font-black px-1.5 rounded-sm">
                  ₹{getUserBetTotal('color', 'red')}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* TOTAL OVER/UNDER (BIG/SMALL) */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
            <span>Total Over/Under Market</span>
            <span className="font-mono text-amber-600 dark:text-cyan-400 text-[10px]">ODDS: 2.00</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTileClick('size', 'big')}
              className="relative h-12 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 text-white active:scale-95 font-extrabold text-xs flex items-center justify-between transition-all cursor-pointer disabled:opacity-40 border border-blue-500 shadow-xs"
            >
              <div className="text-left">
                <span className="text-xs font-black uppercase tracking-wider">Total Over (5-9)</span>
                <span className="text-[10px] text-blue-100 block font-medium">Big Outcome</span>
              </div>
              <span className="text-xs font-mono font-black text-white bg-black/20 px-2 py-0.5 rounded border border-white/20">
                2.00
              </span>
              {getUserBetTotal('size', 'big') > 0 && (
                <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-slate-950 text-[9px] font-black px-1.5 rounded-sm">
                  ₹{getUserBetTotal('size', 'big')}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTileClick('size', 'small')}
              className="relative h-12 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 active:scale-95 font-extrabold text-xs flex items-center justify-between transition-all cursor-pointer disabled:opacity-40 border border-amber-400 shadow-xs"
            >
              <div className="text-left">
                <span className="text-xs font-black uppercase tracking-wider">Total Under (0-4)</span>
                <span className="text-[10px] text-amber-950 block font-medium">Small Outcome</span>
              </div>
              <span className="text-xs font-mono font-black text-slate-950 bg-black/15 px-2 py-0.5 rounded border border-black/20">
                2.00
              </span>
              {getUserBetTotal('size', 'small') > 0 && (
                <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-slate-950 text-[9px] font-black px-1.5 rounded-sm">
                  ₹{getUserBetTotal('size', 'small')}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* EXACT DIGIT MARKET (0-9) */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
            <span>Exact Score / Digit (0-9)</span>
            <span className="font-mono text-emerald-600 dark:text-[#23a8ff] text-[10px] font-black">9.00 ODDS</span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
              const colorType = getNumberColor(num);
              let btnBorder = 'border-slate-200 dark:border-[#1c406d]';
              let numColor = 'text-slate-800 dark:text-white';
              if (colorType === 'green') {
                btnBorder = 'border-emerald-300 dark:border-emerald-500/50';
                numColor = 'text-emerald-700 dark:text-emerald-300';
              } else if (colorType === 'red') {
                btnBorder = 'border-rose-300 dark:border-rose-500/50';
                numColor = 'text-rose-700 dark:text-rose-300';
              } else if (colorType === 'violet-red' || colorType === 'violet-green') {
                btnBorder = 'border-purple-300 dark:border-purple-500/50';
                numColor = 'text-purple-700 dark:text-purple-300';
              }

              const betAmount = getUserBetTotal('number', num);

              return (
                <button
                  key={num}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleTileClick('number', num)}
                  className={`relative h-12 rounded-xl bg-slate-50 hover:bg-slate-100 border ${btnBorder} font-mono font-black flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer disabled:opacity-40 shadow-xs dark:bg-[#0b192c] dark:hover:bg-[#15325b]`}
                >
                  <span className={`text-base leading-none ${numColor}`}>{num}</span>
                  <span className="text-[9px] font-mono font-bold text-blue-600 dark:text-[#0099ff] mt-0.5">9.00</span>
                  {betAmount > 0 && (
                    <span className="absolute -top-1.5 -right-1 bg-[#8bc53f] text-slate-950 text-[8px] font-black px-1 rounded-sm">
                      ₹{betAmount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Multipliers & Random Roll Bar */}
        <div className="pt-1 flex items-center justify-between gap-1 overflow-x-auto">
          <button
            type="button"
            disabled={isLocked}
            onClick={handleRandom}
            className="h-8 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-40 shadow-xs"
          >
            <Dice5 className="w-3.5 h-3.5 text-amber-300" />
            <span>Random</span>
          </button>

          <div className="flex items-center gap-1">
            {[1, 5, 10, 20, 50, 100].map((mult) => (
              <button
                key={mult}
                type="button"
                disabled={isLocked}
                onClick={() => handleTileClick('color', 'green')}
                className="h-8 px-2.5 rounded-lg bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 dark:bg-[#0b192c] dark:border-[#1c406d] dark:hover:bg-[#15325b] dark:text-slate-300 font-mono font-bold text-xs transition-colors shrink-0 cursor-pointer disabled:opacity-40"
              >
                ×{mult}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. 5XBET Mobile Results & Bets Log */}
      <div className="bg-white border-2 border-slate-200/90 shadow-[0_8px_30px_rgba(0,30,80,0.06)] rounded-2xl p-4 space-y-3.5 text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:via-[#10243e] dark:to-[#0a182c] dark:border-[#255085] dark:text-white">
        {/* Tab segmented switch */}
        <div className="grid grid-cols-3 p-1 rounded-xl bg-slate-100 text-xs font-black border border-slate-200 dark:bg-[#091526] dark:border-[#1e4270]">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setActiveTab('history');
            }}
            className={`py-1.5 rounded-lg text-center transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#0099ff] text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Match Results
          </button>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setActiveTab('chart');
            }}
            className={`py-1.5 rounded-lg text-center transition-all cursor-pointer ${
              activeTab === 'chart'
                ? 'bg-[#0099ff] text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Odds Chart
          </button>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setActiveTab('mybets');
            }}
            className={`py-1.5 rounded-lg text-center transition-all cursor-pointer ${
              activeTab === 'mybets'
                ? 'bg-[#0099ff] text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            My Slip ({userBets.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'history' && (
          <div className="divide-y divide-slate-100 dark:divide-[#1c406d]/80">
            {history.slice(0, 10).map((r) => (
              <div key={r.roundId} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  {renderColorDot(r.color)}
                  <span className="font-mono text-slate-500 dark:text-slate-400 text-[11px]">#{r.roundId.slice(-4)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-black text-slate-900 dark:text-white text-sm">{r.winningNumber}</span>
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 capitalize">{r.size}</span>
                  <span className="text-[11px] font-bold text-blue-600 dark:text-cyan-300 capitalize">{r.color}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'chart' && (
          <div className="space-y-3 pt-1">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Number Frequencies:</div>
            <div className="grid grid-cols-5 gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                const count = history.filter((h) => h.winningNumber === num).length;
                return (
                  <div
                    key={num}
                    className="p-2 rounded-xl bg-slate-50 border border-slate-200 dark:bg-[#0b192c] dark:border-[#1c406d] text-center"
                  >
                    <div className="font-mono font-black text-slate-900 dark:text-white text-base">{num}</div>
                    <div className="text-[10px] font-mono text-blue-600 dark:text-[#0099ff] font-bold">{count}x</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'mybets' && (
          <div>
            {userBets.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No active or settled bets in this session yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#1c406d]/80 max-h-60 overflow-y-auto">
                {userBets.slice(0, 15).map((b) => {
                  const status = normalizeBetStatus(b.status);
                  const stake = getBetStake(b);
                  const payout = getBetPayout(b);
                  const netProfit = getBetNetProfit(b);
                  const periodId = getBetPeriodId(b);
                  return (
                    <div key={b.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white capitalize">
                          {formatBetSelection(b)}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          Period #{periodId.slice(-4)} · Stake ₹{stake}
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={`font-mono font-bold ${
                            status === 'WON'
                              ? 'text-emerald-600 dark:text-[#8bc53f]'
                              : status === 'LOST'
                              ? 'text-rose-600 dark:text-rose-400'
                              : status === 'REFUNDED'
                              ? 'text-sky-600 dark:text-sky-300'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {status === 'PENDING'
                            ? `₹${stake}`
                            : `${netProfit > 0 ? '+' : netProfit < 0 ? '-' : ''}₹${Math.abs(netProfit).toFixed(netProfit % 1 === 0 ? 0 : 2)}`}
                        </div>
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border inline-block mt-0.5 ${
                            status === 'WON'
                              ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/70 dark:text-[#8bc53f] dark:border-emerald-500/40'
                              : status === 'LOST'
                              ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/70 dark:text-rose-400 dark:border-rose-500/40'
                              : status === 'REFUNDED'
                              ? 'bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-500/40'
                              : 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-500/40'
                          }`}
                        >
                          {status}{status === 'WON' && payout > 0 ? ` · ₹${payout.toFixed(payout % 1 === 0 ? 0 : 2)}` : ''}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

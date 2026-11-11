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
    <div className="space-y-3.5 pb-24 select-none text-white">
      {/* 1. 1xlite Mobile Match Header Bar */}
      <div className="flex items-center justify-between gap-1 p-1 rounded-xl bg-[#10243e] border border-[#1c406d]">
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
                    ? 'bg-[#0099ff] text-white shadow-[0_0_8px_rgba(0,153,255,0.4)]'
                    : 'text-slate-400 hover:text-white'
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
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#15325b] cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      {/* 2. 5XBET Match Station Scoreboard Card */}
      <div className="relative bg-gradient-to-b from-[#152e50] via-[#10243e] to-[#0a182c] border border-[#255085] rounded-2xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.5)] overflow-hidden text-white backdrop-blur-sm">
        {/* Subtle freeze indicator badge */}
        {isLocked && (
          <div className="absolute top-0 right-0 left-0 bg-rose-600 text-white text-[10px] font-black py-0.5 text-center tracking-wider uppercase animate-pulse shadow-md">
            MARKET FROZEN (COMPUTING RESULT)
          </div>
        )}

        <div className="flex items-center justify-between pt-1 pb-3 border-b border-[#214775]">
          <div>
            <div className="text-[11px] text-cyan-300 font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="uppercase tracking-wide">LIVE WINGO 1M</span>
            </div>
            <div className="text-base font-black font-mono text-white tracking-wider mt-0.5 text-cyan-200">
              #{currentRoundId}
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">COUNTDOWN</div>
            <div
              className={`text-3xl font-black font-mono tracking-tight tabular-nums ${
                isLocked
                  ? 'text-rose-400 animate-pulse drop-shadow-[0_0_12px_rgba(244,63,94,0.6)]'
                  : secondsRemaining <= 10
                  ? 'text-amber-400 animate-pulse drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]'
                  : 'text-white drop-shadow-[0_0_14px_rgba(0,229,255,0.4)]'
              }`}
            >
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Recent outcomes strip */}
        <div className="pt-3 flex items-center justify-between">
          <div className="text-[10px] font-black text-amber-300 uppercase tracking-wider flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>RECENT:</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {recentResults.slice(0, 6).map((item) => {
              const colorType = getNumberColor(item.winningNumber);
              let chipBg = 'bg-[#15325b] text-white border-[#27538d]';
              if (colorType === 'green') chipBg = 'bg-emerald-950 text-emerald-300 border-emerald-500/70 shadow-[0_0_8px_rgba(16,185,129,0.4)]';
              if (colorType === 'red') chipBg = 'bg-rose-950 text-rose-300 border-rose-500/70 shadow-[0_0_8px_rgba(244,63,94,0.4)]';
              if (colorType === 'violet-red') chipBg = 'bg-purple-950 text-purple-200 border-purple-500/70 shadow-[0_0_8px_rgba(168,85,247,0.4)]';
              if (colorType === 'violet-green') chipBg = 'bg-teal-950 text-teal-200 border-teal-500/70 shadow-[0_0_8px_rgba(20,184,166,0.4)]';

              return (
                <div
                  key={item.roundId}
                  className={`w-7 h-7 rounded-lg border-2 ${chipBg} flex items-center justify-center font-mono font-black text-xs shrink-0`}
                >
                  {item.winningNumber}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. 5XBET Mobile Sports Odds Grid */}
      <div className="bg-gradient-to-b from-[#152e50] via-[#10243e] to-[#0a182c] border border-[#255085] rounded-2xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.5)] space-y-4 relative backdrop-blur-sm">
        {/* Mobile Guest Auth Callout: BOTH Log In & Register */}
        {!isAuthenticated && (
          <div className="bg-gradient-to-r from-[#173a66] to-[#123157] border border-[#2c5484] p-3 rounded-xl flex items-center justify-between gap-2 shadow-md">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0099ff] to-[#0055b3] flex items-center justify-center shrink-0 border border-[#00c8ff]/40 shadow-xs">
                <Lock className="w-4 h-4 text-white" />
              </div>
              <div className="text-[11px] leading-tight">
                <div className="font-extrabold text-white flex items-center gap-1">
                  <span>Sign In to Place Bets</span>
                  <span className="text-[9px] bg-[#8bc53f] text-slate-950 font-black px-1.5 py-0.2 rounded uppercase">₹100 Bonus</span>
                </div>
                <div className="text-cyan-200 text-[10px] truncate mt-0.5">
                  Official 5XBET Royale Arena
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onRequireAuth?.('signin')}
                className="px-3 py-1.5 rounded-lg bg-[#1875bb] hover:bg-[#1e8de0] active:scale-95 text-white font-black text-xs whitespace-nowrap transition-transform cursor-pointer shadow-sm border border-[#3ba1f0]/40"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => onRequireAuth?.('signup')}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#8bc53f] to-[#71a62d] hover:from-[#9de340] active:scale-95 text-slate-950 font-black text-xs whitespace-nowrap transition-transform cursor-pointer shadow-[0_0_8px_rgba(139,197,63,0.4)]"
              >
                Register
              </button>
            </div>
          </div>
        )}

        {/* 1X2 COLOR MARKET */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-wider">
            <span>1X2 Color Market</span>
            <span className="font-mono text-cyan-400 text-[10px]">DECIMAL ODDS</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTileClick('color', 'green')}
              className="relative h-14 rounded-xl bg-gradient-to-b from-emerald-800 to-emerald-950 border border-emerald-500/50 hover:border-emerald-400 active:scale-95 text-white font-extrabold text-xs flex flex-col items-center justify-center shadow-md transition-all cursor-pointer disabled:opacity-40"
            >
              <span className="text-xs font-black uppercase tracking-wider">Green</span>
              <span className="text-xs font-mono font-black text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded mt-0.5 border border-emerald-500/40">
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
              className="relative h-14 rounded-xl bg-gradient-to-b from-purple-800 to-purple-950 border border-purple-500/50 hover:border-purple-400 active:scale-95 text-white font-extrabold text-xs flex flex-col items-center justify-center shadow-md transition-all cursor-pointer disabled:opacity-40"
            >
              <span className="text-xs font-black uppercase tracking-wider">Violet</span>
              <span className="text-xs font-mono font-black text-purple-200 bg-purple-950/80 px-2 py-0.5 rounded mt-0.5 border border-purple-500/40">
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
              className="relative h-14 rounded-xl bg-gradient-to-b from-rose-800 to-rose-950 border border-rose-500/50 hover:border-rose-400 active:scale-95 text-white font-extrabold text-xs flex flex-col items-center justify-center shadow-md transition-all cursor-pointer disabled:opacity-40"
            >
              <span className="text-xs font-black uppercase tracking-wider">Red</span>
              <span className="text-xs font-mono font-black text-rose-300 bg-rose-950/80 px-2 py-0.5 rounded mt-0.5 border border-rose-500/40">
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
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-wider">
            <span>Total Over/Under Market</span>
            <span className="font-mono text-cyan-400 text-[10px]">ODDS: 2.00</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTileClick('size', 'big')}
              className="relative h-12 px-3 rounded-xl bg-[#0b192c] hover:bg-[#15325b] border border-[#1c406d] active:scale-95 text-white font-extrabold text-xs flex items-center justify-between transition-all cursor-pointer disabled:opacity-40"
            >
              <div className="text-left">
                <span className="text-xs font-black uppercase tracking-wider">Total Over (5-9)</span>
                <span className="text-[10px] text-slate-400 block font-medium">Big Outcome</span>
              </div>
              <span className="text-xs font-mono font-black text-[#23a8ff] bg-[#15325b] px-2 py-0.5 rounded border border-[#1c406d]">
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
              className="relative h-12 px-3 rounded-xl bg-[#0b192c] hover:bg-[#15325b] border border-[#1c406d] active:scale-95 text-white font-extrabold text-xs flex items-center justify-between transition-all cursor-pointer disabled:opacity-40"
            >
              <div className="text-left">
                <span className="text-xs font-black uppercase tracking-wider">Total Under (0-4)</span>
                <span className="text-[10px] text-slate-400 block font-medium">Small Outcome</span>
              </div>
              <span className="text-xs font-mono font-black text-[#23a8ff] bg-[#15325b] px-2 py-0.5 rounded border border-[#1c406d]">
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
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-wider">
            <span>Exact Score / Digit (0-9)</span>
            <span className="font-mono text-[#23a8ff] text-[10px] font-black">9.00 ODDS</span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
              const colorType = getNumberColor(num);
              let btnBorder = 'border-[#1c406d]';
              let numColor = 'text-white';
              if (colorType === 'green') {
                btnBorder = 'border-emerald-500/50';
                numColor = 'text-emerald-300';
              } else if (colorType === 'red') {
                btnBorder = 'border-rose-500/50';
                numColor = 'text-rose-300';
              } else if (colorType === 'violet-red' || colorType === 'violet-green') {
                btnBorder = 'border-purple-500/50';
                numColor = 'text-purple-300';
              }

              const betAmount = getUserBetTotal('number', num);

              return (
                <button
                  key={num}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleTileClick('number', num)}
                  className={`relative h-12 rounded-xl bg-[#0b192c] hover:bg-[#15325b] border ${btnBorder} font-mono font-black flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer disabled:opacity-40 shadow-xs`}
                >
                  <span className={`text-base leading-none ${numColor}`}>{num}</span>
                  <span className="text-[9px] font-mono font-bold text-[#0099ff] mt-0.5">9.00</span>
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
            className="h-8 px-2.5 rounded-lg bg-[#15325b] hover:bg-[#1c406d] text-white font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-40 border border-[#1c406d]"
          >
            <Dice5 className="w-3.5 h-3.5 text-cyan-300" />
            <span>Random</span>
          </button>

          <div className="flex items-center gap-1">
            {[1, 5, 10, 20, 50, 100].map((mult) => (
              <button
                key={mult}
                type="button"
                disabled={isLocked}
                onClick={() => handleTileClick('color', 'green')}
                className="h-8 px-2.5 rounded-lg bg-[#0b192c] border border-[#1c406d] hover:bg-[#15325b] text-slate-300 font-mono font-bold text-xs transition-colors shrink-0 cursor-pointer disabled:opacity-40"
              >
                ×{mult}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. 5XBET Mobile Results & Bets Log */}
      <div className="bg-gradient-to-b from-[#152e50] via-[#10243e] to-[#0a182c] border border-[#255085] rounded-2xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.5)] space-y-3.5 backdrop-blur-sm">
        {/* Tab segmented switch */}
        <div className="grid grid-cols-3 p-1 rounded-xl bg-[#091526] text-xs font-black border border-[#1e4270]">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setActiveTab('history');
            }}
            className={`py-1.5 rounded-lg text-center transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#0099ff] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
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
                ? 'bg-[#0099ff] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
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
                ? 'bg-[#0099ff] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            My Slip ({userBets.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'history' && (
          <div className="divide-y divide-[#1c406d]/80">
            {history.slice(0, 10).map((r) => (
              <div key={r.roundId} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  {renderColorDot(r.color)}
                  <span className="font-mono text-slate-400 text-[11px]">#{r.roundId.slice(-4)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-black text-white text-sm">{r.winningNumber}</span>
                  <span className="text-[11px] font-bold text-slate-300 capitalize">{r.size}</span>
                  <span className="text-[11px] font-bold text-cyan-300 capitalize">{r.color}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'chart' && (
          <div className="space-y-3 pt-1">
            <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Number Frequencies:</div>
            <div className="grid grid-cols-5 gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                const count = history.filter((h) => h.winningNumber === num).length;
                return (
                  <div
                    key={num}
                    className="p-2 rounded-xl bg-[#0b192c] border border-[#1c406d] text-center"
                  >
                    <div className="font-mono font-black text-white text-base">{num}</div>
                    <div className="text-[10px] font-mono text-[#0099ff] font-bold">{count}x</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'mybets' && (
          <div>
            {userBets.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No active or settled bets in this session yet.
              </div>
            ) : (
              <div className="divide-y divide-[#1c406d]/80 max-h-60 overflow-y-auto">
                {userBets.slice(0, 15).map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-white capitalize">
                        {b.category} · {b.target}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Period #{b.roundId.slice(-4)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-200">₹{b.amount}</div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          b.status === 'won'
                            ? 'text-[#8bc53f]'
                            : b.status === 'lost'
                            ? 'text-slate-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {b.status} {b.payoutAmount ? `(+₹${b.payoutAmount})` : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

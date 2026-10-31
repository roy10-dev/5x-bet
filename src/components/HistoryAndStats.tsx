import React, { useState } from 'react';
import { History, BarChart3, User, Cpu, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { RoundResult, getNumberColor } from '../game/rules';
import { UserBetRecord } from '../utils/storage';
import { sounds } from '../utils/audio';

interface HistoryAndStatsProps {
  history: RoundResult[];
  userBets: UserBetRecord[];
  currentRoundLiabilityMap?: Record<number, number>;
}

export const HistoryAndStats: React.FC<HistoryAndStatsProps> = ({
  history,
  userBets,
  currentRoundLiabilityMap,
}) => {
  const [activeTab, setActiveTab] = useState<'history' | 'chart' | 'my_history' | 'engine'>('history');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  const totalPages = Math.max(1, Math.ceil(history.length / itemsPerPage));
  const displayedHistory = history.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Render ball dot
  const renderNumberBadge = (num: number) => {
    const colorType = getNumberColor(num);
    let colorClass = 'text-rose-400';
    if (colorType === 'green') colorClass = 'text-emerald-400';
    if (colorType === 'violet-red' || colorType === 'violet-green') colorClass = 'text-purple-400';

    return (
      <span className={`font-mono font-bold text-base ${colorClass}`}>
        {num}
      </span>
    );
  };

  // Render color circle
  const renderColorDot = (num: number) => {
    const colorType = getNumberColor(num);
    if (colorType === 'green') {
      return <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 inline-block shadow-sm shadow-emerald-500/50" />;
    }
    if (colorType === 'red') {
      return <span className="w-3.5 h-3.5 rounded-full bg-rose-500 inline-block shadow-sm shadow-rose-500/50" />;
    }
    if (colorType === 'violet-red') {
      return (
        <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-r from-purple-500 to-rose-500 inline-block shadow-sm" />
      );
    }
    return (
      <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-r from-purple-500 to-emerald-500 inline-block shadow-sm" />
    );
  };

  // Compute stats for Chart tab
  const numberFrequency: Record<number, number> = {};
  for (let i = 0; i <= 9; i++) numberFrequency[i] = 0;
  let bigCount = 0;
  let smallCount = 0;
  let greenCount = 0;
  let redCount = 0;
  let violetCount = 0;

  history.forEach((h) => {
    numberFrequency[h.winningNumber] = (numberFrequency[h.winningNumber] || 0) + 1;
    if (h.size === 'big') bigCount++;
    else smallCount++;

    const c = getNumberColor(h.winningNumber);
    if (c === 'green') greenCount++;
    else if (c === 'red') redCount++;
    else violetCount++;
  });

  const maxFreq = Math.max(1, ...Object.values(numberFrequency));

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
      {/* Navigation Tabs (Game History / Chart / My History / House Engine) */}
      <div className="grid grid-cols-4 border-b border-slate-800 p-1 bg-slate-950/70">
        {[
          { id: 'history', label: 'Game History', icon: History },
          { id: 'chart', label: 'Trends & Chart', icon: BarChart3 },
          { id: 'my_history', label: 'My Bets', icon: User },
          { id: 'engine', label: 'Risk Engine', icon: Cpu },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                sounds.playClick();
                setActiveTab(tab.id as typeof activeTab);
              }}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-1 rounded-xl text-center font-semibold text-[11px] transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-md border border-rose-400/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Game History Table */}
      {activeTab === 'history' && (
        <div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-rose-600/90 text-white uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Period</th>
                  <th className="py-2.5 px-3 text-center">Number</th>
                  <th className="py-2.5 px-3 text-center">Big / Small</th>
                  <th className="py-2.5 px-3 text-center">Color</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {displayedHistory.map((item) => (
                  <tr key={item.roundId} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-2.5 px-3 text-slate-300 font-medium">
                      {item.roundId}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {renderNumberBadge(item.winningNumber)}
                    </td>
                    <td className="py-2.5 px-3 text-center capitalize font-sans text-slate-300">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        item.size === 'big'
                          ? 'bg-amber-950/70 text-amber-300 border border-amber-600/30'
                          : 'bg-sky-950/70 text-sky-300 border border-sky-600/30'
                      }`}>
                        {item.size}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center">
                        {renderColorDot(item.winningNumber)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between p-3 border-t border-slate-800 text-xs text-slate-400">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => {
                sounds.playClick();
                setCurrentPage((p) => Math.max(1, p - 1));
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => {
                sounds.playClick();
                setCurrentPage((p) => Math.min(totalPages, p + 1));
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Chart & Trends */}
      {activeTab === 'chart' && (
        <div className="p-4 space-y-4">
          {/* Big vs Small distribution */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <span>Size Ratio (Big vs Small)</span>
              <span className="text-slate-400 font-mono">
                Big {bigCount} : Small {smallCount}
              </span>
            </div>
            <div className="w-full h-3 bg-sky-600 rounded-full overflow-hidden flex shadow-inner">
              <div
                className="h-full bg-amber-500 transition-all duration-500"
                style={{ width: `${(bigCount / Math.max(1, bigCount + smallCount)) * 100}%` }}
                title={`Big: ${bigCount}`}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span className="text-amber-400 font-semibold">Big (5-9): {Math.round((bigCount / Math.max(1, bigCount + smallCount)) * 100)}%</span>
              <span className="text-sky-400 font-semibold">Small (0-4): {Math.round((smallCount / Math.max(1, bigCount + smallCount)) * 100)}%</span>
            </div>
          </div>

          {/* Color distribution */}
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-1.5">
              Color Frequency
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40">
                <div className="text-[10px] text-emerald-400 font-semibold">Green</div>
                <div className="text-lg font-bold font-mono text-emerald-300">{greenCount}</div>
              </div>
              <div className="p-2 rounded-xl bg-purple-950/60 border border-purple-500/40">
                <div className="text-[10px] text-purple-400 font-semibold">Violet</div>
                <div className="text-lg font-bold font-mono text-purple-300">{violetCount}</div>
              </div>
              <div className="p-2 rounded-xl bg-rose-950/60 border border-rose-500/40">
                <div className="text-[10px] text-rose-400 font-semibold">Red</div>
                <div className="text-lg font-bold font-mono text-rose-300">{redCount}</div>
              </div>
            </div>
          </div>

          {/* Number 0-9 Bar Frequency Chart */}
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-2">
              Number Occurrence Chart (0 - 9)
            </div>
            <div className="flex items-end justify-between gap-1.5 h-28 pt-4 pb-2 px-1 bg-slate-950/60 rounded-xl border border-slate-800">
              {Array.from({ length: 10 }).map((_, i) => {
                const count = numberFrequency[i] || 0;
                const heightPercent = Math.max(15, (count / maxFreq) * 100);
                const color = getNumberColor(i);
                let barColor = 'bg-rose-500';
                if (color === 'green') barColor = 'bg-emerald-500';
                if (color === 'violet-red' || color === 'violet-green') barColor = 'bg-purple-500';

                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[9px] font-mono text-slate-400">{count}</span>
                    <div
                      className={`w-full rounded-t-md ${barColor} transition-all duration-500 shadow-sm`}
                      style={{ height: `${heightPercent}%` }}
                    />
                    <span className="text-xs font-bold font-mono text-slate-300 mt-0.5">{i}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: My History */}
      {activeTab === 'my_history' && (
        <div className="p-3">
          {userBets.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 space-y-1">
              <Clock className="w-8 h-8 mx-auto text-slate-600 mb-2" />
              <p className="font-semibold text-slate-300">No bets placed yet</p>
              <p>Place your prediction in the current round to view active bet tickets!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {userBets.map((bet) => (
                <div
                  key={bet.id}
                  className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-slate-400 text-[11px]">#{bet.roundId}</span>
                      <span className="font-bold text-white capitalize">
                        {bet.category}: {String(bet.target)}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Bet Amount: ₹{bet.amount} • Multiplier: {bet.multiplier}x
                    </div>
                  </div>

                  <div className="text-right">
                    {bet.status === 'pending' && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-600/40 text-[10px] font-semibold animate-pulse">
                        In Play
                      </span>
                    )}
                    {bet.status === 'won' && (
                      <div className="text-emerald-400 font-bold font-mono flex items-center gap-1 justify-end">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        +₹{bet.payoutAmount?.toLocaleString()}
                      </div>
                    )}
                    {bet.status === 'lost' && (
                      <div className="text-rose-400 font-mono text-[11px] flex items-center gap-1 justify-end">
                        <XCircle className="w-3.5 h-3.5" />
                        -₹{bet.amount}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Risk Minimization Engine Live Breakdown */}
      {activeTab === 'engine' && (
        <div className="p-4 space-y-3">
          <div className="text-xs text-slate-300 space-y-1">
            <div className="font-bold text-amber-300 flex items-center gap-1.5">
              <Cpu className="w-4 h-4" />
              House Risk Minimization Engine (Automated House Edge)
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              At the 55-second freeze, the engine aggregates liabilities across all 10 possible outcome numbers (0-9) and automatically selects the number with lowest total payout liability.
            </p>
          </div>

          <div className="space-y-1.5 bg-slate-950/70 p-3 rounded-xl border border-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 mb-2 flex justify-between">
              <span>Outcome Candidate</span>
              <span>Computed Payout Liability</span>
            </div>

            {Array.from({ length: 10 }).map((_, num) => {
              const liability = currentRoundLiabilityMap?.[num] || 0;
              const isLowest = currentRoundLiabilityMap
                ? liability === Math.min(...Object.values(currentRoundLiabilityMap))
                : false;

              return (
                <div key={num} className="flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[11px] font-bold text-white">
                      {num}
                    </span>
                    <span className="text-[11px] text-slate-400 capitalize">
                      {num >= 5 ? 'Big' : 'Small'} • {getNumberColor(num)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`font-bold ${isLowest ? 'text-emerald-400' : 'text-slate-300'}`}>
                      ₹{liability.toLocaleString()}
                    </span>
                    {isLowest && (
                      <span className="text-[9px] font-bold bg-emerald-950 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-600/40">
                        Min Risk
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

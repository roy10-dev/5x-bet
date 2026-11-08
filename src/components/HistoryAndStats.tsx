import React, { useState } from 'react';
import { History, BarChart3, User, Cpu, ChevronLeft, ChevronRight } from 'lucide-react';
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

  const renderNumberBadge = (num: number) => {
    const colorType = getNumberColor(num);
    let colorClass = 'text-stone-900';
    if (colorType === 'green') colorClass = 'text-emerald-700';
    if (colorType === 'red') colorClass = 'text-rose-700';
    if (colorType === 'violet-red' || colorType === 'violet-green') colorClass = 'text-purple-700';

    return (
      <span className={`font-mono font-bold text-sm ${colorClass}`}>
        {num}
      </span>
    );
  };

  const renderColorIndicator = (num: number) => {
    const colorType = getNumberColor(num);
    if (colorType === 'green') {
      return <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" title="Green" />;
    }
    if (colorType === 'red') {
      return <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500" title="Red" />;
    }
    if (colorType === 'violet-red') {
      return <span className="inline-block w-2.5 h-2.5 rounded-full bg-gradient-to-r from-purple-500 to-rose-500" title="Violet & Red" />;
    }
    return <span className="inline-block w-2.5 h-2.5 rounded-full bg-gradient-to-r from-purple-500 to-emerald-500" title="Violet & Green" />;
  };

  // Outcome statistics
  const numberFrequency: Record<number, number> = {};
  for (let i = 0; i <= 9; i++) numberFrequency[i] = 0;
  let bigCount = 0;
  let smallCount = 0;

  history.forEach((h) => {
    numberFrequency[h.winningNumber] = (numberFrequency[h.winningNumber] || 0) + 1;
    if (h.size === 'big') bigCount++;
    else smallCount++;
  });

  const maxFreq = Math.max(1, ...Object.values(numberFrequency));

  return (
    <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* Navigation Tabs */}
      <div className="flex items-center border-b border-stone-100 p-1.5 bg-stone-50/60 overflow-x-auto gap-1">
        {[
          { id: 'history', label: 'History', icon: History },
          { id: 'chart', label: 'Chart', icon: BarChart3 },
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
              className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Game History */}
      {activeTab === 'history' && (
        <div className="divide-y divide-stone-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/80 text-stone-500 text-[11px] font-semibold border-b border-stone-100">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Period</th>
                  <th className="py-2.5 px-3 text-center font-medium">Number</th>
                  <th className="py-2.5 px-3 text-center font-medium">Size</th>
                  <th className="py-2.5 px-4 text-right font-medium">Color</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50 font-mono">
                {displayedHistory.map((item) => (
                  <tr key={item.roundId} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-2.5 px-4 text-stone-700 font-medium">
                      #{item.roundId}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {renderNumberBadge(item.winningNumber)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-sans capitalize text-stone-600 font-medium">
                      {item.size}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {renderColorIndicator(item.winningNumber)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-3 flex items-center justify-between text-xs text-stone-500">
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-7 h-7 rounded-lg border border-stone-200 flex items-center justify-center hover:bg-stone-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-7 h-7 rounded-lg border border-stone-200 flex items-center justify-center hover:bg-stone-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Chart & Outcome Distribution */}
      {activeTab === 'chart' && (
        <div className="p-4 space-y-4">
          <div>
            <div className="text-xs font-semibold text-stone-800 mb-2">
              Number Frequency (Recent Rounds)
            </div>
            <div className="space-y-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                const count = numberFrequency[num] || 0;
                const pct = Math.round((count / maxFreq) * 100);
                return (
                  <div key={num} className="flex items-center gap-2 text-xs font-mono">
                    <span className="w-4 text-stone-900 font-bold">{num}</span>
                    <div className="flex-1 h-3 bg-stone-100 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-stone-800 rounded-sm transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right text-stone-500 text-[11px] tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
            <span className="text-stone-500">Size Breakdown:</span>
            <div className="flex items-center gap-3 font-mono font-medium">
              <span className="text-stone-800">Big: {bigCount}</span>
              <span aria-hidden="true" className="text-stone-300">·</span>
              <span className="text-stone-800">Small: {smallCount}</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: My Bets */}
      {activeTab === 'my_history' && (
        <div className="p-4">
          {userBets.length === 0 ? (
            <div className="py-8 text-center text-xs text-stone-400">
              No bets placed yet in this session.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {userBets.map((bet) => {
                const isWon = bet.status === 'won';
                return (
                  <div
                    key={bet.id}
                    className="p-3 rounded-xl border border-stone-100 bg-stone-50/50 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-stone-900 flex items-center gap-1.5">
                        <span className="capitalize">{bet.category}</span>
                        <span className="font-mono text-stone-600">[{bet.target}]</span>
                      </div>
                      <div className="text-[11px] text-stone-400 font-mono mt-0.5">
                        Period #{bet.roundId}
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className={`font-mono font-bold ${
                          isWon ? 'text-emerald-700' : 'text-stone-500'
                        }`}
                      >
                        {isWon ? `+₹${bet.payoutAmount?.toLocaleString()}` : `-₹${bet.amount}`}
                      </div>
                      <div className="text-[10px] font-medium uppercase tracking-wider text-stone-400 mt-0.5">
                        {bet.status}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Risk Minimization Engine */}
      {activeTab === 'engine' && (
        <div className="p-4 space-y-3">
          <div className="text-xs text-stone-600 leading-relaxed">
            The platform computes potential operator liability L(n) for all outcomes (0 through 9) in real time, selecting the winning number that ensures minimum net house liability.
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 text-[11px] font-semibold">
                <tr>
                  <th className="py-2 px-3">Outcome</th>
                  <th className="py-2 px-3 text-right">Potential Liability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 font-mono">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                  const liability = currentRoundLiabilityMap?.[digit] || 0;
                  return (
                    <tr key={digit} className="hover:bg-stone-50">
                      <td className="py-1.5 px-3 text-stone-900 font-bold">
                        Digit {digit}
                      </td>
                      <td className="py-1.5 px-3 text-right text-stone-700 tabular-nums">
                        ₹{liability.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

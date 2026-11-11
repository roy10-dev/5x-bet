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
    let colorClass = 'text-white bg-[#15325b] border-[#27538d]';
    if (colorType === 'green') colorClass = 'text-emerald-300 bg-emerald-950/80 border-emerald-500/50';
    if (colorType === 'red') colorClass = 'text-rose-300 bg-rose-950/80 border-rose-500/50';
    if (colorType === 'violet-red' || colorType === 'violet-green') colorClass = 'text-purple-200 bg-purple-950/80 border-purple-500/50';

    return (
      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md border font-mono font-black text-xs ${colorClass}`}>
        {num}
      </span>
    );
  };

  const renderColorIndicator = (num: number) => {
    const colorType = getNumberColor(num);
    if (colorType === 'green') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span>Green</span>
        </span>
      );
    }
    if (colorType === 'red') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-rose-400 font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          <span>Red</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-purple-300 font-bold">
        <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
        <span>Violet</span>
      </span>
    );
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
    <div className="bg-white border-2 border-slate-200/90 shadow-[0_8px_30px_rgba(0,30,80,0.06)] rounded-2xl overflow-hidden flex flex-col text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:via-[#10243e] dark:to-[#0a182c] dark:border-[#255085] dark:text-white">
      {/* 5XBET Navigation Sub-tabs */}
      <div className="flex items-center border-b border-slate-200 bg-slate-100 dark:border-[#214775] dark:bg-[#091526] p-2 overflow-x-auto gap-1.5">
        {[
          { id: 'history', label: 'Match History', icon: History },
          { id: 'chart', label: 'Frequency Chart', icon: BarChart3 },
          { id: 'my_history', label: 'My Bet Slips', icon: User },
          { id: 'engine', label: 'Server Risk Engine', icon: Cpu },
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
              className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[#0099ff] to-[#0077cc] text-white shadow-sm border border-[#00c8ff]/40'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-[#132c4d]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Game Match History */}
      {activeTab === 'history' && (
        <div className="divide-y divide-slate-200 dark:divide-[#254a75]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 dark:bg-[#142844] dark:text-slate-300 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-[#254a75]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Match Period</th>
                  <th className="py-2.5 px-2 text-center font-semibold">Digit</th>
                  <th className="py-2.5 px-2 text-center font-semibold">Over/Under</th>
                  <th className="py-2.5 px-3 text-right font-semibold">1X2 Color</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#254a75]/60 font-mono">
                {displayedHistory.map((item) => (
                  <tr key={item.roundId} className="hover:bg-slate-50 dark:hover:bg-[#204066]/50 transition-colors">
                    <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200 font-bold">
                      #{item.roundId}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      {renderNumberBadge(item.winningNumber)}
                    </td>
                    <td className="py-2.5 px-2 text-center font-sans capitalize font-bold">
                      <span className={`px-2 py-0.5 rounded text-[11px] ${item.size === 'big' ? 'bg-blue-50 text-blue-700 dark:bg-[#142844] dark:text-[#00c8ff]' : 'bg-amber-50 text-amber-800 dark:bg-[#142844] dark:text-amber-300'}`}>
                        {item.size}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-sans">
                      {renderColorIndicator(item.winningNumber)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-3 flex items-center justify-between text-xs text-slate-600 bg-slate-50 border-t border-slate-200 dark:text-slate-300 dark:bg-[#142844] dark:border-[#254a75]">
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-7 h-7 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2c5484] dark:bg-[#1c385c] dark:text-white dark:hover:bg-[#254a75] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-7 h-7 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2c5484] dark:bg-[#1c385c] dark:text-white dark:hover:bg-[#254a75] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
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
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider flex items-center justify-between">
              <span>Digit Frequency Statistics</span>
              <span className="text-[11px] font-mono text-blue-600 dark:text-[#23a8ff]">Last {history.length} Matches</span>
            </div>
            <div className="space-y-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                const count = numberFrequency[num] || 0;
                const pct = Math.round((count / maxFreq) * 100);
                return (
                  <div key={num} className="flex items-center gap-2 text-xs font-mono">
                    <span className="w-5 text-slate-900 dark:text-white font-black">{num}</span>
                    <div className="flex-1 h-3 bg-slate-100 dark:bg-[#0b192c] rounded overflow-hidden border border-slate-200 dark:border-[#1c406d]">
                      <div
                        className="h-full bg-gradient-to-r from-[#0099ff] to-[#8bc53f] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-7 text-right text-blue-600 dark:text-cyan-300 text-[11px] tabular-nums font-bold">
                      {count}x
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-[#1c406d] flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Total Over / Under Distribution:</span>
            <div className="flex items-center gap-3 font-mono font-bold">
              <span className="text-blue-600 dark:text-[#23a8ff]">Over (Big): {bigCount}</span>
              <span className="text-slate-400">·</span>
              <span className="text-amber-600 dark:text-amber-400">Under (Small): {smallCount}</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: My Bets */}
      {activeTab === 'my_history' && (
        <div className="p-4">
          {userBets.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No active or settled bets in this session yet.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {userBets.map((bet) => {
                const isWon = bet.status === 'won';
                return (
                  <div
                    key={bet.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 dark:border-[#1c406d] dark:bg-[#0b192c] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span className="capitalize">{bet.category}</span>
                        <span className="font-mono text-blue-600 dark:text-cyan-300">[{bet.target}]</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                        Period #{bet.roundId}
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className={`font-mono font-black ${
                          isWon ? 'text-emerald-600 dark:text-[#8bc53f]' : 'text-slate-400'
                        }`}
                      >
                        {isWon ? `+₹${bet.payoutAmount?.toLocaleString()}` : `-₹${bet.amount}`}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5">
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

      {/* Tab 4: Server Risk Minimization Engine */}
      {activeTab === 'engine' && (
        <div className="p-4 space-y-3">
          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-[#0b192c] p-3 rounded-xl border border-slate-200 dark:border-[#1c406d]">
            <div className="font-bold text-blue-600 dark:text-[#0099ff] mb-1 flex items-center gap-1.5">
              <span>Authoritative Risk Engine L(n)</span>
            </div>
            The server calculates house liabilities L(0..9) for each outcome on every tick and enforces deterministic, balanced settlement.
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 dark:bg-[#0b192c] dark:text-slate-400 text-[11px] font-bold uppercase border-b border-slate-200 dark:border-[#1c406d]">
                <tr>
                  <th className="py-2 px-3">Outcome Digit</th>
                  <th className="py-2 px-3 text-right">Potential House Liability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1c406d]/60 font-mono">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                  const liability = currentRoundLiabilityMap?.[digit] || 0;
                  return (
                    <tr key={digit} className="hover:bg-slate-50 dark:hover:bg-[#15325b]/40">
                      <td className="py-2 px-3 text-slate-900 dark:text-white font-black">
                        Digit {digit}
                      </td>
                      <td className="py-2 px-3 text-right text-blue-600 dark:text-cyan-300 tabular-nums font-bold">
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

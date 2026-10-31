import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Sparkles, Bell, Trophy, ShieldCheck, Gamepad2, Gift, User, Home, Share2, HelpCircle } from 'lucide-react';
import {
  BetCategory,
  BetTarget,
  Bet,
  RoundResult,
  runRiskMinimizationEngine,
  getNumberColor,
  getNumberSize,
  checkBetWin,
} from './game/rules';
import {
  loadWalletBalance,
  saveWalletBalance,
  loadTransactions,
  saveTransactions,
  loadHistory,
  saveHistory,
  loadUserBets,
  saveUserBets,
  UserBetRecord,
  WalletTransaction,
} from './utils/storage';
import { generateSimulatedRoundBets } from './game/simulation';
import { sounds } from './utils/audio';

import { Header } from './components/Header';
import { RoundTimerCard } from './components/RoundTimerCard';
import { BettingGrid } from './components/BettingGrid';
import { BetSlipModal } from './components/BetSlipModal';
import { DepositModal } from './components/DepositModal';
import { WithdrawModal } from './components/WithdrawModal';
import { RoundResultModal } from './components/RoundResultModal';
import { HistoryAndStats } from './components/HistoryAndStats';
import { HowToPlayModal } from './components/HowToPlayModal';

export default function App() {
  // 1. Persistent State
  const [balance, setBalance] = useState<number>(() => loadWalletBalance());
  const [transactions, setTransactions] = useState<WalletTransaction[]>(() => loadTransactions());
  const [history, setHistory] = useState<RoundResult[]>(() => loadHistory());
  const [userBets, setUserBets] = useState<UserBetRecord[]>(() => loadUserBets());

  // 2. Round Loop State
  const [gameMode, setGameMode] = useState<string>('1m');
  const [roundDuration, setRoundDuration] = useState<number>(60); // 60s standard loop
  const [secondsRemaining, setSecondsRemaining] = useState<number>(60);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [currentRoundId, setCurrentRoundId] = useState<string>(() => {
    const now = new Date();
    const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
    return `${ymd}00${Math.floor(1000 + Math.random() * 9000)}`;
  });

  // 3. Pool & Participants (Simulated realistic betting pool)
  const [activeParticipants, setActiveParticipants] = useState<number>(750);
  const [totalRoundPool, setTotalRoundPool] = useState<number>(85400);
  const [simulatedBets, setSimulatedBets] = useState<Bet[]>([]);
  const [currentRoundUserBets, setCurrentRoundUserBets] = useState<UserBetRecord[]>([]);

  // 4. Modals State
  const [isDepositOpen, setIsDepositOpen] = useState<boolean>(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState<boolean>(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState<boolean>(false);
  const [isResultOpen, setIsResultOpen] = useState<boolean>(false);
  const [latestRoundResult, setLatestRoundResult] = useState<RoundResult | null>(null);

  // 5. Bet Slip State
  const [isBetSlipOpen, setIsBetSlipOpen] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<BetCategory | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<BetTarget | null>(null);
  const [initialMultiplier, setInitialMultiplier] = useState<number>(1);

  // Bottom navigation tab state
  const [activeNavTab, setActiveNavTab] = useState<'home' | 'activity' | 'promotion' | 'account'>('home');

  // References for handling interval logic cleanly
  const roundStateRef = useRef({
    balance,
    currentRoundId,
    simulatedBets,
    currentRoundUserBets,
    history,
    userBets,
    transactions,
    isLocked,
    roundDuration,
  });

  useEffect(() => {
    roundStateRef.current = {
      balance,
      currentRoundId,
      simulatedBets,
      currentRoundUserBets,
      history,
      userBets,
      transactions,
      isLocked,
      roundDuration,
    };
  }, [balance, currentRoundId, simulatedBets, currentRoundUserBets, history, userBets, transactions, isLocked, roundDuration]);

  // Save balance and transactions on change
  useEffect(() => {
    saveWalletBalance(balance);
  }, [balance]);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveUserBets(userBets);
  }, [userBets]);

  // Initialize pool for a new round
  const initializeRoundPool = (rId: string) => {
    const sim = generateSimulatedRoundBets(rId);
    setSimulatedBets(sim.bets);
    setActiveParticipants(sim.participantCount);
    setTotalRoundPool(sim.totalPointsPool);
    setCurrentRoundUserBets([]);
  };

  // Initial round setup
  useEffect(() => {
    initializeRoundPool(currentRoundId);
  }, []);

  // Mode change handler
  const handleGameModeChange = (modeId: string) => {
    sounds.playClick();
    setGameMode(modeId);
    let dur = 60;
    if (modeId === '30s') dur = 30;
    if (modeId === '3m') dur = 180;
    if (modeId === '5m') dur = 300;
    setRoundDuration(dur);
    setSecondsRemaining(dur);
    setIsLocked(false);
  };

  // Round Resolution Function (Triggered at 00:00)
  const resolveCurrentRound = () => {
    const state = roundStateRef.current;
    const allBets: Bet[] = [...state.simulatedBets, ...state.currentRoundUserBets];

    // Run Risk Minimization Engine (House Edge Calculation)
    // Selects outcome that yields the lowest payout liability!
    const engineOutcome = runRiskMinimizationEngine(allBets);
    const winNum = engineOutcome.winningNumber;
    const color = getNumberColor(winNum);
    const size = getNumberSize(winNum);

    // Evaluate user bets
    let roundWinnings = 0;
    const updatedRoundUserBets: UserBetRecord[] = state.currentRoundUserBets.map((bet) => {
      const won = checkBetWin(bet.category, bet.target, winNum);
      const payoutAmount = won ? bet.amount * bet.multiplier : 0;
      if (won) {
        roundWinnings += payoutAmount;
      }
      return {
        ...bet,
        status: won ? 'won' : 'lost',
        won,
        payoutAmount,
        winningNumber: winNum,
      };
    });

    // Update wallet balance if user won
    if (roundWinnings > 0) {
      const newBal = state.balance + roundWinnings;
      setBalance(newBal);

      // Add transaction
      const tx: WalletTransaction = {
        id: `tx-win-${Date.now()}`,
        type: 'bet_payout',
        amount: roundWinnings,
        balanceAfter: newBal,
        method: 'System Payout',
        details: `Won Round #${state.currentRoundId} (Number ${winNum})`,
        timestamp: Date.now(),
      };
      setTransactions((prev) => [tx, ...prev]);
      sounds.playWin();
    } else if (state.currentRoundUserBets.length > 0) {
      sounds.playLoss();
    }

    // Update global user bets list
    if (updatedRoundUserBets.length > 0) {
      setUserBets((prev) => [...updatedRoundUserBets, ...prev]);
    }

    // Create Round Result Record
    const resultRecord: RoundResult = {
      roundId: state.currentRoundId,
      winningNumber: winNum,
      color,
      size,
      totalPool: state.simulatedBets.reduce((a, b) => a + b.amount, 0) + (roundWinnings > 0 ? 45000 : 38000),
      totalParticipants: 450 + Math.floor(Math.random() * 700),
      houseLiability: engineOutcome.lowestLiability,
      timestamp: Date.now(),
    };

    setHistory((prev) => [resultRecord, ...prev.slice(0, 99)]);
    setLatestRoundResult(resultRecord);
    setIsResultOpen(true);

    // Start Next Round
    const nextRoundNumber = parseInt(state.currentRoundId.slice(-4), 10) + 1;
    const datePrefix = state.currentRoundId.slice(0, -4);
    const nextRoundId = `${datePrefix}${String(nextRoundNumber).padStart(4, '0')}`;

    setCurrentRoundId(nextRoundId);
    setSecondsRemaining(state.roundDuration);
    setIsLocked(false);
    initializeRoundPool(nextRoundId);
  };

  // 60-Second Loop Timer Engine
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        // Freeze point check (<= 5 seconds: 00:05 to 00:00)
        if (prev <= 6 && prev > 1) {
          if (!roundStateRef.current.isLocked) {
            setIsLocked(true);
            sounds.playFreezeWarning();
          }
          sounds.playTick(750);
        } else if (prev <= 1) {
          // Timer reached 00:00 - RESOLVE ROUND!
          resolveCurrentRound();
          return roundStateRef.current.roundDuration;
        } else {
          // Normal countdown second
          if (prev % 10 === 0) {
            // Slight tick every 10 seconds
            sounds.playTick(450);
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Open Bet Slip for chosen category / target
  const handleSelectBet = (category: BetCategory, target: BetTarget, presetMultiplier: number = 1) => {
    setSelectedCategory(category);
    setSelectedTarget(target);
    setInitialMultiplier(presetMultiplier);
    setIsBetSlipOpen(true);
  };

  // Confirm Bet Handler
  const handleConfirmBet = (
    category: BetCategory,
    target: BetTarget,
    totalAmount: number,
    multiplier: number
  ) => {
    if (balance < totalAmount) return;

    // Deduct immediately in real-time
    const newBal = balance - totalAmount;
    setBalance(newBal);

    const newBet: UserBetRecord = {
      id: `ubet-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      category,
      target,
      amount: totalAmount,
      multiplier,
      potentialPayout: totalAmount * multiplier,
      placedAt: Date.now(),
      roundId: currentRoundId,
      status: 'pending',
    };

    setCurrentRoundUserBets((prev) => [...prev, newBet]);

    // Record wallet deduction transaction
    const tx: WalletTransaction = {
      id: `tx-bet-${Date.now()}`,
      type: 'bet_deduct',
      amount: totalAmount,
      balanceAfter: newBal,
      method: 'Game Contract Bet',
      details: `Placed ₹${totalAmount} on ${category.toUpperCase()} [${String(target)}]`,
      timestamp: Date.now(),
    };
    setTransactions((prev) => [tx, ...prev]);
    setTotalRoundPool((prev) => prev + totalAmount);
  };

  // Deposit Success Handler
  const handleDepositSuccess = (amount: number, method: string) => {
    const newBal = balance + amount;
    setBalance(newBal);
    const tx: WalletTransaction = {
      id: `tx-dep-${Date.now()}`,
      type: 'deposit',
      amount,
      balanceAfter: newBal,
      method,
      details: `Wallet Recharge via ${method}`,
      timestamp: Date.now(),
    };
    setTransactions((prev) => [tx, ...prev]);
  };

  // Withdraw Success Handler
  const handleWithdrawSuccess = (amount: number, details: string) => {
    const newBal = balance - amount;
    setBalance(newBal);
    const tx: WalletTransaction = {
      id: `tx-wd-${Date.now()}`,
      type: 'withdraw',
      amount,
      balanceAfter: newBal,
      method: 'IMPS/UPI Payout',
      details,
      timestamp: Date.now(),
    };
    setTransactions((prev) => [tx, ...prev]);
  };

  // Reset balance to default ₹5,000.00
  const handleResetBalance = () => {
    sounds.playWin();
    setBalance(5000.0);
    const tx: WalletTransaction = {
      id: `tx-reset-${Date.now()}`,
      type: 'deposit',
      amount: 5000,
      balanceAfter: 5000,
      method: 'Demo Balance Reset',
      details: 'Restored dummy wallet balance to ₹5,000.00',
      timestamp: Date.now(),
    };
    setTransactions((prev) => [tx, ...prev]);
  };

  // Calculate current round liability breakdown for transparent display
  const allCurrentBets = [...simulatedBets, ...currentRoundUserBets];
  const currentEngineResult = runRiskMinimizationEngine(allCurrentBets);

  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100 flex flex-col justify-between selection:bg-rose-500 selection:text-white font-sans antialiased">
      {/* Top Header */}
      <Header
        balance={balance}
        onOpenDeposit={() => setIsDepositOpen(true)}
        onOpenWithdraw={() => setIsWithdrawOpen(true)}
        onResetBalance={handleResetBalance}
      />

      {/* Main Game Shell */}
      <main className="flex-1 max-w-xl w-full mx-auto p-3 space-y-3 pb-24">
        {/* Live Audio Ticker Banner */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300 shadow-sm overflow-hidden">
          <div className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
            <Bell className="w-3 h-3 animate-bounce" />
          </div>
          <div className="truncate flex-1 font-medium">
            <span className="text-amber-400 font-bold mr-1.5">[Notice]</span>
            All recharge channels active. 60-second rounds with 55s freeze point and real-time risk minimization.
          </div>
          <button
            type="button"
            onClick={() => setIsHowToPlayOpen(true)}
            className="text-rose-400 hover:text-rose-300 font-bold shrink-0 text-[11px] underline cursor-pointer"
          >
            Detail
          </button>
        </div>

        {/* Navigation Screen switch for demo */}
        {activeNavTab === 'home' && (
          <div className="space-y-3 animate-in fade-in duration-150">
            {/* 1. Timer & Round Info Card */}
            <RoundTimerCard
              currentRoundId={currentRoundId}
              secondsRemaining={secondsRemaining}
              isLocked={isLocked}
              recentResults={history}
              activeParticipants={activeParticipants}
              totalRoundPool={totalRoundPool}
              onOpenHowToPlay={() => setIsHowToPlayOpen(true)}
              activeGameMode={gameMode}
              onChangeGameMode={handleGameModeChange}
            />

            {/* 2. Betting Control Grid */}
            <BettingGrid
              isLocked={isLocked}
              onSelectBet={handleSelectBet}
              userActiveBets={currentRoundUserBets}
            />

            {/* 3. History, Trend Charts & Live Risk Engine Breakdown */}
            <HistoryAndStats
              history={history}
              userBets={userBets}
              currentRoundLiabilityMap={currentEngineResult.liabilityMap}
            />
          </div>
        )}

        {/* Promotion Tab */}
        {activeNavTab === 'promotion' && (
          <div className="space-y-3 animate-in fade-in duration-150">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/60 via-slate-900 to-slate-900 border border-amber-500/40 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-500/50 mx-auto flex items-center justify-center text-amber-400">
                <Gift className="w-6 h-6 animate-pulse" />
              </div>
              <h2 className="text-lg font-bold text-white">Agent & Partner Rebates</h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Invite friends and receive up to 1.2% turnover commission on all color and number bets every round.
              </p>
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">Your Invite Code:</span>
                <span className="text-amber-400 font-bold text-sm">4728097</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  sounds.playWin();
                  navigator.clipboard?.writeText('https://wingo-royale.app?ref=4728097');
                  alert('Referral invitation link copied to clipboard!');
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold text-xs shadow-lg shadow-amber-950 cursor-pointer"
              >
                Copy Invitation Link
              </button>
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {activeNavTab === 'activity' && (
          <div className="space-y-3 animate-in fade-in duration-150">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                Active Tournaments & Jackpots
              </h3>
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-xs">
                  <div>
                    <div className="font-bold text-white">Daily Streak Challenge</div>
                    <div className="text-[10px] text-slate-400">Win 5 color predictions in a row</div>
                  </div>
                  <span className="text-emerald-400 font-mono font-bold bg-emerald-950/60 px-2 py-1 rounded-lg border border-emerald-600/40">
                    +₹2,500 Reward
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-xs">
                  <div>
                    <div className="font-bold text-white">Super 9x Number Hunter</div>
                    <div className="text-[10px] text-slate-400">Hit exact number predictions</div>
                  </div>
                  <span className="text-amber-400 font-mono font-bold bg-amber-950/60 px-2 py-1 rounded-lg border border-amber-600/40">
                    +₹10,000 Pool
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Account Tab */}
        {activeNavTab === 'account' && (
          <div className="space-y-3 animate-in fade-in duration-150">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-rose-600 p-0.5">
                  <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center">
                    <User className="w-7 h-7 text-amber-300" />
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">MEMBERNNGM71XJ</h3>
                  <div className="text-xs text-slate-400 font-mono">UID: 4728097 • VIP 1 Level</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400">Wallet Balance</span>
                  <div className="text-xl font-mono font-black text-amber-300">
                    ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDepositOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                  >
                    Deposit
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsWithdrawOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
                  >
                    Withdraw
                  </button>
                </div>
              </div>

              {/* Transactions log preview */}
              <div>
                <h4 className="font-semibold text-xs text-slate-300 mb-2">Recent Wallet Transactions</h4>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {transactions.slice(0, 8).map((tx) => (
                    <div key={tx.id} className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-white capitalize">{tx.details}</div>
                        <div className="text-[10px] text-slate-500">{new Date(tx.timestamp).toLocaleTimeString()}</div>
                      </div>
                      <div className={`font-mono font-bold ${tx.type === 'deposit' || tx.type === 'bet_payout' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {tx.type === 'deposit' || tx.type === 'bet_payout' ? '+' : '-'}₹{tx.amount.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Bottom Navigation Bar (Home, Activity, Promotion, Account) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-3 py-2 shadow-2xl">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'activity', label: 'Activity', icon: Trophy },
            { id: 'promotion', label: 'Promotion', icon: Gift },
            { id: 'account', label: 'Account', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeNavTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setActiveNavTab(item.id as typeof activeNavTab);
                }}
                className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all cursor-pointer ${
                  isActive
                    ? 'text-rose-400 font-bold'
                    : 'text-slate-500 hover:text-slate-300 font-medium'
                }`}
              >
                <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-rose-500 scale-110' : ''}`} />
                <span className="text-[10px] tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Dialogs */}
      {/* 1. Bet Slip Drawer/Modal */}
      <BetSlipModal
        isOpen={isBetSlipOpen}
        onClose={() => setIsBetSlipOpen(false)}
        category={selectedCategory}
        target={selectedTarget}
        walletBalance={balance}
        initialMultiplier={initialMultiplier}
        onConfirmBet={handleConfirmBet}
        onOpenDeposit={() => setIsDepositOpen(true)}
      />

      {/* 2. Deposit Modal */}
      <DepositModal
        isOpen={isDepositOpen}
        onClose={() => setIsDepositOpen(false)}
        onDepositSuccess={handleDepositSuccess}
      />

      {/* 3. Withdraw Modal */}
      <WithdrawModal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        walletBalance={balance}
        onWithdrawSuccess={handleWithdrawSuccess}
      />

      {/* 4. Round Result Celebration Modal */}
      <RoundResultModal
        isOpen={isResultOpen}
        onClose={() => setIsResultOpen(false)}
        result={latestRoundResult}
        userRoundBets={currentRoundUserBets}
      />

      {/* 5. How To Play Rules Modal */}
      <HowToPlayModal
        isOpen={isHowToPlayOpen}
        onClose={() => setIsHowToPlayOpen(false)}
      />
    </div>
  );
}

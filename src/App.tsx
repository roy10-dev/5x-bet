import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  Trophy,
  Gift,
  User,
  Home,
  Crown,
  Award,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Database,
  ShieldCheck,
  LogIn,
  LogOut,
  Copy,
  Check,
  Zap,
} from 'lucide-react';
import {
  BetCategory,
  BetTarget,
  Bet,
  RoundResult,
  runRiskMinimizationEngine,
  getNumberColor,
  getNumberSize,
  checkBetWin,
  calculateVipProgress,
  VIP_TIERS,
} from './game/rules';
import {
  loadWalletBalance,
  saveWalletBalance,
  loadTotalBetVolume,
  saveTotalBetVolume,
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
import { MobileGameView } from './components/MobileGameView';
import { BetSlipModal } from './components/BetSlipModal';
import { DepositModal } from './components/DepositModal';
import { WithdrawModal } from './components/WithdrawModal';
import { RoundResultModal } from './components/RoundResultModal';
import { HistoryAndStats } from './components/HistoryAndStats';
import { HowToPlayModal } from './components/HowToPlayModal';
import { AuthModal } from './components/AuthModal';
import { useIsMobile } from './hooks/useMediaQuery';
import {
  getActiveUser,
  logoutUser,
  subscribeToAuthChanges,
  AppUserProfile,
  fetchUserWalletAndProfile,
  recordBetInSupabase,
  settleBetInSupabase,
  recordDepositInSupabase,
  recordWithdrawalInSupabase,
  fetchUserTransactionsFromSupabase,
  recordRoundInSupabase,
  fetchRoundsFromSupabase,
  fetchUserBetsFromSupabase,
  fetchAuthoritativeGameState,
  placeBetOnServer,
} from './lib/supabase';

export default function App() {
  // 1. Persistent State
  const [balance, setBalance] = useState<number>(() => loadWalletBalance());
  const [totalBetVolume, setTotalBetVolume] = useState<number>(() => loadTotalBetVolume());
  const [transactions, setTransactions] = useState<WalletTransaction[]>(() => loadTransactions());
  const [history, setHistory] = useState<RoundResult[]>(() => loadHistory());
  const [userBets, setUserBets] = useState<UserBetRecord[]>(() => loadUserBets());
  const [showVipRoadmap, setShowVipRoadmap] = useState<boolean>(false);
  const [copiedInvite, setCopiedInvite] = useState<boolean>(false);

  // 2. Round Loop State
  const [gameMode, setGameMode] = useState<string>('1m');
  const [roundDuration, setRoundDuration] = useState<number>(60);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(60);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [currentRoundId, setCurrentRoundId] = useState<string>(() => {
    const now = new Date();
    const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
    return `${ymd}00${Math.floor(1000 + Math.random() * 9000)}`;
  });

  // 3. Pool & Participants
  const [activeParticipants, setActiveParticipants] = useState<number>(750);
  const [totalRoundPool, setTotalRoundPool] = useState<number>(85400);
  const [simulatedBets, setSimulatedBets] = useState<Bet[]>([]);
  const [currentRoundUserBets, setCurrentRoundUserBets] = useState<UserBetRecord[]>([]);

  // 4. Modals & Auth State
  const [user, setUser] = useState<AppUserProfile | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup'>('signin');
  const [authNoticeMessage, setAuthNoticeMessage] = useState<string>('');
  const [isDepositOpen, setIsDepositOpen] = useState<boolean>(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState<boolean>(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState<boolean>(false);
  const [isResultOpen, setIsResultOpen] = useState<boolean>(false);
  const [latestRoundResult, setLatestRoundResult] = useState<RoundResult | null>(null);

  const isMobile = useIsMobile();

  const syncUserWithDatabase = async (userId: string) => {
    try {
      const walletData = await fetchUserWalletAndProfile(userId);
      if (walletData) {
        setBalance(walletData.balance);
        saveWalletBalance(walletData.balance);
        setTotalBetVolume(walletData.totalVolume);
        saveTotalBetVolume(walletData.totalVolume);
      }
      const remoteTxs = await fetchUserTransactionsFromSupabase(userId);
      if (remoteTxs && remoteTxs.length > 0) {
        setTransactions(remoteTxs);
        saveTransactions(remoteTxs);
      }
      const remoteBets = await fetchUserBetsFromSupabase(userId);
      if (remoteBets && remoteBets.length > 0) {
        setUserBets(remoteBets);
        saveUserBets(remoteBets);
      }
      const remoteRounds = await fetchRoundsFromSupabase();
      if (remoteRounds && remoteRounds.length > 0) {
        setHistory(remoteRounds);
        saveHistory(remoteRounds);
      }
    } catch (err) {
      console.warn('Sync with Supabase failed:', err);
    }
  };

  useEffect(() => {
    getActiveUser().then((initialUser) => {
      setUser(initialUser);
      if (initialUser) {
        syncUserWithDatabase(initialUser.id);
      }
    });

    const unsubscribe = subscribeToAuthChanges((updatedUser) => {
      setUser(updatedUser);
      if (updatedUser) {
        syncUserWithDatabase(updatedUser.id);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    sounds.playClick();
    await logoutUser();
    setUser(null);
  };

  // 5. Bet Slip State
  const [isBetSlipOpen, setIsBetSlipOpen] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<BetCategory | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<BetTarget | null>(null);
  const [initialMultiplier, setInitialMultiplier] = useState<number>(1);

  // Navigation tab state
  const [activeNavTab, setActiveNavTab] = useState<'home' | 'activity' | 'promotion' | 'account'>('home');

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
  }, [
    balance,
    currentRoundId,
    simulatedBets,
    currentRoundUserBets,
    history,
    userBets,
    transactions,
    isLocked,
    roundDuration,
  ]);

  // Handle Game Mode Changing
  const handleGameModeChange = (mode: string) => {
    sounds.playClick();
    setGameMode(mode);
    let dur = 60;
    if (mode === '30s') dur = 30;
    if (mode === '3m') dur = 180;
    if (mode === '5m') dur = 300;
    setRoundDuration(dur);
    setSecondsRemaining(dur);
    setIsLocked(false);
  };

  // 1-Second Authoritative Server Synchronization Loop
  useEffect(() => {
    let isMounted = true;

    const syncServerState = async () => {
      try {
        const state = await fetchAuthoritativeGameState();
        if (!state || !isMounted) {
          // Fallback countdown if offline
          setSecondsRemaining((prev) => Math.max(0, prev - 1));
          return;
        }

        setSecondsRemaining(state.secondsRemaining);
        setIsLocked(Boolean(state.isLocked));
        if (state.activeParticipants) setActiveParticipants(state.activeParticipants);
        if (state.totalPool) setTotalRoundPool(state.totalPool);

        // Sound effects at freeze point
        if (state.secondsRemaining <= 5 && state.secondsRemaining > 0) {
          sounds.playTick();
        }

        // When the server transitions to a new period
        if (state.roundId && state.roundId !== roundStateRef.current.currentRoundId) {
          const prevRoundId = roundStateRef.current.currentRoundId;
          setCurrentRoundId(state.roundId);
          setCurrentRoundUserBets([]);

          // Update recent outcome chips from server
          if (state.recentResults && state.recentResults.length > 0) {
            setHistory(state.recentResults);
            saveHistory(state.recentResults);

            const lastOutcome = state.recentResults[0];
            if (lastOutcome && lastOutcome.roundId === prevRoundId) {
              setLatestRoundResult(lastOutcome);
              setIsResultOpen(true);
            }
          }

          // Automatically sync user wallet balance & settled bets from database/server
          if (user) {
            syncUserWithDatabase(user.id);
          }
        }
      } catch (err) {
        console.warn('Game state sync fallback:', err);
      }
    };

    syncServerState();
    const timer = setInterval(syncServerState, 1000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [user]);

  // Periodic bot traffic generator
  useEffect(() => {
    const botInterval = setInterval(() => {
      if (!isLocked) {
        const simData = generateSimulatedRoundBets(currentRoundId);
        setSimulatedBets(simData.bets);
        setActiveParticipants(simData.participantCount);
        setTotalRoundPool(simData.totalPointsPool);
      }
    }, 4000);

    return () => clearInterval(botInterval);
  }, [isLocked, currentRoundId]);

  // Round Resolution Function
  const resolveRound = () => {
    const current = roundStateRef.current;
    const allBets: Bet[] = [
      ...current.simulatedBets,
      ...current.currentRoundUserBets,
    ];

    const engineResult = runRiskMinimizationEngine(allBets);
    const winningNum = engineResult.winningNumber;
    const winningColor = getNumberColor(winningNum);
    const winningSize = getNumberSize(winningNum);

    const roundRes: RoundResult = {
      roundId: current.currentRoundId,
      winningNumber: winningNum,
      color: winningColor,
      size: winningSize,
      totalPool: totalRoundPool,
      totalParticipants: activeParticipants,
      houseLiability: engineResult.lowestLiability,
      timestamp: Date.now(),
    };

    let totalRoundWinnings = 0;
    const evaluatedUserBets: UserBetRecord[] = current.currentRoundUserBets.map((ub) => {
      const isWin = checkBetWin(ub.category, ub.target, winningNum);
      let payout = 0;
      if (isWin) {
        let mult = 9.0;
        if (ub.category === 'size') mult = 2.0;
        else if (ub.category === 'color') {
          if (ub.target === 'violet') mult = 4.5;
          else if ((ub.target === 'green' && winningNum === 5) || (ub.target === 'red' && winningNum === 0)) {
            mult = 1.5;
          } else {
            mult = 2.0;
          }
        }
        payout = (ub.amount * 0.98) * mult;
        totalRoundWinnings += payout;
      }

      return {
        ...ub,
        status: isWin ? 'won' : 'lost',
        won: isWin,
        payoutAmount: payout,
      };
    });

    const newHistory = [roundRes, ...current.history.slice(0, 49)];
    setHistory(newHistory);
    saveHistory(newHistory);

    const updatedUserBets = [...evaluatedUserBets, ...current.userBets];
    setUserBets(updatedUserBets);
    saveUserBets(updatedUserBets);

    if (totalRoundWinnings > 0) {
      const newBal = current.balance + totalRoundWinnings;
      setBalance(newBal);
      saveWalletBalance(newBal);

      const winTx: WalletTransaction = {
        id: `tx_${Date.now()}`,
        type: 'bet_payout',
        amount: totalRoundWinnings,
        balanceAfter: newBal,
        timestamp: Date.now(),
        details: `Won payout for Round #${current.currentRoundId}`,
      };
      const newTxList = [winTx, ...current.transactions];
      setTransactions(newTxList);
      saveTransactions(newTxList);
      sounds.playWin();
    }

    // Sync settlement to Supabase for logged-in user
    if (user && !user.isDemo) {
      evaluatedUserBets.forEach((ub) => {
        settleBetInSupabase({
          userId: user.id,
          betId: ub.id,
          roundId: current.currentRoundId,
          won: Boolean(ub.won),
          payoutAmount: ub.payoutAmount || 0,
          currentBalance: current.balance,
        });
      });
    }

    // Persist completed round to public.rounds table
    recordRoundInSupabase({
      roundId: current.currentRoundId,
      gameMode,
      winningNumber: winningNum,
      winningColor: winningColor,
      winningSize: winningSize,
      totalPool: totalRoundPool,
      totalPayout: totalRoundWinnings,
      houseProfit: Math.max(0, totalRoundPool - totalRoundWinnings),
    });

    setLatestRoundResult(roundRes);
    setIsResultOpen(true);

    const nextRoundNumber = parseInt(current.currentRoundId.slice(-4), 10) + 1;
    const now = new Date();
    const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
    const nextRoundId = `${ymd}00${String(nextRoundNumber).padStart(4, '0')}`;
    setCurrentRoundId(nextRoundId);

    setSimulatedBets([]);
    setCurrentRoundUserBets([]);
    setIsLocked(false);
    setActiveParticipants(Math.floor(650 + Math.random() * 200));
    setTotalRoundPool(Math.floor(75000 + Math.random() * 40000));
  };

  // Authentication check helper
  const requireAuthForAction = (
    reason: string = 'Please log in or register to place bets and receive instant payouts.',
    tab: 'signin' | 'signup' = 'signin'
  ) => {
    sounds.playClick();
    setAuthNoticeMessage(reason);
    setAuthModalTab(tab);
    setIsAuthOpen(true);
  };

  const handleOpenDeposit = () => {
    if (!user) {
      requireAuthForAction('Please sign in or create an account to deposit funds.');
      return;
    }
    setIsDepositOpen(true);
  };

  const handleOpenWithdraw = () => {
    if (!user) {
      requireAuthForAction('Please sign in or create an account to withdraw funds.');
      return;
    }
    setIsWithdrawOpen(true);
  };

  // Open Bet Slip (Strictly Requires User to Be Signed In)
  const handleSelectBet = (category: BetCategory, target: BetTarget, presetMultiplier?: number) => {
    if (!user) {
      requireAuthForAction('Please sign in or create an account to place bets.');
      return;
    }
    setSelectedCategory(category);
    setSelectedTarget(target);
    setInitialMultiplier(presetMultiplier || 1);
    setIsBetSlipOpen(true);
  };

  // Confirm Bet from Slip
  const handleConfirmBet = async (
    category: BetCategory,
    target: BetTarget,
    totalAmount: number,
    multiplier: number
  ) => {
    if (!user) {
      requireAuthForAction('Please sign in or create an account to place bets.');
      return;
    }
    if (isLocked) {
      alert('Betting window for this period is closed.');
      return;
    }

    let updatedBalance = Math.max(0, balance - totalAmount);

    try {
      const serverRes = await placeBetOnServer({
        userId: user.id,
        userName: user.name,
        roundId: currentRoundId,
        category,
        target,
        amount: totalAmount,
        multiplier,
      });

      if (serverRes) {
        if (!serverRes.success && serverRes.error) {
          alert(serverRes.error);
          return;
        }
        if (typeof serverRes.newBalance === 'number') {
          updatedBalance = serverRes.newBalance;
        }
      }
    } catch {
      // Graceful fallback to local balance if server API call fails
    }

    const newBal = updatedBalance;
    setBalance(newBal);
    saveWalletBalance(newBal);

    const newTurnover = totalBetVolume + totalAmount;
    setTotalBetVolume(newTurnover);
    saveTotalBetVolume(newTurnover);

    const newRecord: UserBetRecord = {
      id: `bet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      roundId: currentRoundId,
      category,
      target,
      amount: totalAmount,
      multiplier,
      potentialPayout: totalAmount * multiplier,
      placedAt: Date.now(),
      status: 'pending',
    };

    setCurrentRoundUserBets((prev) => [newRecord, ...prev]);

    const tx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      type: 'bet_deduct',
      amount: totalAmount,
      balanceAfter: newBal,
      timestamp: Date.now(),
      details: `Stake placed on ${category} (${target})`,
    };
    const newTxList = [tx, ...transactions];
    setTransactions(newTxList);
    saveTransactions(newTxList);

    // Persist bet in Supabase
    if (user && !user.isDemo) {
      recordBetInSupabase({
        userId: user.id,
        roundId: currentRoundId,
        category,
        target: String(target),
        points: totalAmount,
        multiplier,
        potentialPayout: totalAmount * multiplier,
        currentBalance: balance,
      });
    }
  };

  // Deposit Success
  const handleDepositSuccess = async (amount: number, method: string) => {
    let newBal = balance + amount;
    if (user) {
      try {
        const syncedBal = await recordDepositInSupabase({
          userId: user.id,
          amount,
          method,
          currentBalance: balance,
        });
        if (typeof syncedBal === 'number') {
          newBal = syncedBal;
        }
      } catch {
        // Fallback to local
      }
    }
    setBalance(newBal);
    saveWalletBalance(newBal);

    const tx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      type: 'deposit',
      amount,
      balanceAfter: newBal,
      timestamp: Date.now(),
      details: `Recharge via ${method}`,
    };
    const newTxList = [tx, ...transactions];
    setTransactions(newTxList);
    saveTransactions(newTxList);
  };

  // Withdraw Success
  const handleWithdrawSuccess = async (amount: number, details: string) => {
    let newBal = Math.max(0, balance - amount);
    if (user) {
      try {
        const syncedBal = await recordWithdrawalInSupabase({
          userId: user.id,
          amount,
          payoutMode: details.includes('UPI') ? 'UPI' : 'IMPS',
          payoutTarget: details,
          currentBalance: balance,
        });
        if (typeof syncedBal === 'number') {
          newBal = syncedBal;
        }
      } catch {
        // Fallback to local
      }
    }
    setBalance(newBal);
    saveWalletBalance(newBal);

    const tx: WalletTransaction = {
      id: `tx_${Date.now()}`,
      type: 'withdraw',
      amount,
      balanceAfter: newBal,
      timestamp: Date.now(),
      details,
    };
    const newTxList = [tx, ...transactions];
    setTransactions(newTxList);
    saveTransactions(newTxList);
  };

  const vipProgress = calculateVipProgress(totalBetVolume);
  const currentEngineResult = runRiskMinimizationEngine([
    ...simulatedBets,
    ...currentRoundUserBets,
  ]);

  const copyReferralLink = () => {
    sounds.playClick();
    navigator.clipboard?.writeText('https://5xbet.com?ref=4728097');
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#14253d] text-white flex flex-col font-sans selection:bg-[#00c8ff] selection:text-white">
      {/* 1. Header Navigation Bar */}
      <Header
        balance={balance}
        vipLevel={vipProgress.currentLevel}
        user={user}
        activeNavTab={activeNavTab}
        onChangeNavTab={setActiveNavTab}
        onOpenAuth={(mode) => {
          setAuthNoticeMessage('');
          setAuthModalTab(mode || 'signin');
          setIsAuthOpen(true);
        }}
        onLogout={handleLogout}
        onOpenDeposit={handleOpenDeposit}
        onOpenWithdraw={handleOpenWithdraw}
      />

      {/* 2. Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 pb-24 md:pb-12">
        {/* SCREEN 1: GAME (HOME) */}
        {activeNavTab === 'home' && (
          <div>
            {/* 1A. Dedicated Mobile Phone Interface (Auto-displayed on mobile screens < 768px) */}
            <div className="block md:hidden">
              <MobileGameView
                currentRoundId={currentRoundId}
                secondsRemaining={secondsRemaining}
                isLocked={isLocked}
                recentResults={history}
                activeParticipants={activeParticipants}
                totalRoundPool={totalRoundPool}
                activeGameMode={gameMode}
                onChangeGameMode={handleGameModeChange}
                onOpenHowToPlay={() => setIsHowToPlayOpen(true)}
                onSelectBet={handleSelectBet}
                userActiveBets={currentRoundUserBets}
                history={history}
                userBets={userBets}
                walletBalance={balance}
                isAuthenticated={Boolean(user)}
                onRequireAuth={(tab) => requireAuthForAction('Please sign in or create an account to start placing bets.', tab)}
              />
            </div>

            {/* 1B. Dedicated Web Desktop Interface (Auto-displayed on tablet & desktop screens >= 768px) */}
            <div className="hidden md:block space-y-6">
              {/* 5XBET Ticker Announcement Banner */}
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#1c385c] border border-[#2c5484] text-xs text-slate-200 shadow-md">
                <div className="flex items-center gap-2 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                  <span className="truncate">
                    Official 5XBET Arena: 60s live round cycle active with authoritative server sync and instant UPI payouts.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHowToPlayOpen(true)}
                  className="text-[#00e5ff] hover:text-white font-bold text-xs shrink-0 cursor-pointer transition-colors"
                >
                  Market Rules & Odds
                </button>
              </div>

              {/* Desktop 2-Column Responsive Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Primary Workstation (Timer & Betting Board) */}
                <div className="lg:col-span-7 xl:col-span-8 space-y-6">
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

                  <BettingGrid
                    isLocked={isLocked}
                    onSelectBet={handleSelectBet}
                    userActiveBets={currentRoundUserBets}
                    isAuthenticated={Boolean(user)}
                    onRequireAuth={(tab) => requireAuthForAction('Please sign in or create an account to start placing bets.', tab)}
                  />
                </div>

                {/* Right Secondary Workstation (Live History & Analytics) */}
                <div className="lg:col-span-5 xl:col-span-4 space-y-6 sticky top-20">
                  <HistoryAndStats
                    history={history}
                    userBets={userBets}
                    currentRoundLiabilityMap={currentEngineResult.liabilityMap}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 2: ACTIVITY & REWARDS */}
        {activeNavTab === 'activity' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                Activity & Rewards
              </h1>
              <p className="text-xs sm:text-sm text-stone-500 mt-1">
                Participate in prediction milestones and claim bonus turnover rebates.
              </p>
            </div>

            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-800 pb-2 border-b border-stone-100">
                <Trophy className="w-4 h-4 text-stone-700" />
                <span>Active Milestones</span>
              </div>

              <div className="divide-y divide-stone-100">
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-stone-900">Daily Prediction Streak</div>
                    <p className="text-xs text-stone-500 mt-0.5">Win 5 color predictions consecutively in one session.</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-sm text-emerald-700 block">+₹2,500</span>
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        alert('Challenge active! Place bets to progress your streak.');
                      }}
                      className="mt-1 px-3 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs transition-colors cursor-pointer"
                    >
                      View Progress
                    </button>
                  </div>
                </div>

                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-stone-900">Super 9x Number Hunter</div>
                    <p className="text-xs text-stone-500 mt-0.5">Place an exact winning single-digit number bet.</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-sm text-emerald-700 block">+₹10,000 Pool</span>
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setActiveNavTab('home');
                      }}
                      className="mt-1 px-3 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs transition-colors cursor-pointer"
                    >
                      Play Now
                    </button>
                  </div>
                </div>

                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-stone-900">High Roller Turnover Volume</div>
                    <p className="text-xs text-stone-500 mt-0.5">Accumulate ₹50,000 in lifetime turnover volume.</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-sm text-stone-900 block">VIP Tier 3</span>
                    <span className="text-[11px] text-stone-400 font-mono mt-0.5 block">
                      Current: ₹{vipProgress.totalVolume.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 3: PROMOTION & REFERRALS */}
        {activeNavTab === 'promotion' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                Agency & Referrals
              </h1>
              <p className="text-xs sm:text-sm text-stone-500 mt-1">
                Invite fellow players and earn recurring turnover rebates every round.
              </p>
            </div>

            {/* Stat Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs">
                <div className="text-xs text-stone-500 font-medium">Total Rebate Earned</div>
                <div className="text-2xl font-bold font-mono text-stone-900 mt-1 tabular-nums">₹14,850.00</div>
              </div>
              <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs">
                <div className="text-xs text-stone-500 font-medium">Referred Players</div>
                <div className="text-2xl font-bold font-mono text-stone-900 mt-1 tabular-nums">28 Active</div>
              </div>
              <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs">
                <div className="text-xs text-stone-500 font-medium">Current Commission Rate</div>
                <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">1.2% Volume</div>
              </div>
            </div>

            {/* Invitation Code & Copy Link Card */}
            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-800 pb-2 border-b border-stone-100">
                <Gift className="w-4 h-4 text-stone-700" />
                <span>Your Referral Details</span>
              </div>

              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                  <div>
                    <div className="text-xs text-stone-500">Unique Invite Code</div>
                    <div className="font-mono font-bold text-stone-900 text-base mt-0.5">4728097</div>
                  </div>
                  <button
                    type="button"
                    onClick={copyReferralLink}
                    className="h-9 px-4 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedInvite ? 'Copied to Clipboard' : 'Copy Invitation Link'}</span>
                  </button>
                </div>

                <div className="text-xs text-stone-500 leading-relaxed">
                  Rebates are calculated automatically at round settlement and credited to your wallet in real time.
                </div>
              </div>
            </div>

            {/* Tier Table */}
            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-3">
              <div className="text-xs font-semibold text-stone-800">Turnover Rebate Tiers</div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500 text-[11px] font-semibold border-b border-stone-100">
                    <tr>
                      <th className="py-2.5 px-3">Partner Level</th>
                      <th className="py-2.5 px-3">Monthly Player Volume</th>
                      <th className="py-2.5 px-3 text-right">Rebate %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-mono">
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-stone-900">Tier 1 Partner</td>
                      <td className="py-2.5 px-3 text-stone-600">₹0 – ₹1,00,000</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">0.6%</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-stone-900">Tier 2 Partner</td>
                      <td className="py-2.5 px-3 text-stone-600">₹1,00,001 – ₹5,00,000</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">0.8%</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-stone-900">Tier 3 Partner</td>
                      <td className="py-2.5 px-3 text-stone-600">₹5,00,001 – ₹20,00,000</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">1.0%</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-stone-900">Master Partner</td>
                      <td className="py-2.5 px-3 text-stone-600">₹20,00,000+</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">1.2%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 4: ACCOUNT & PROFILE */}
        {activeNavTab === 'account' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                Account & Settings
              </h1>
              <p className="text-xs sm:text-sm text-stone-500 mt-1">
                Manage your credentials, VIP membership progression, and wallet.
              </p>
            </div>

            {/* Profile Overview Card */}
            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center font-bold text-lg text-stone-800">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="Profile" className="w-full h-full rounded-full object-cover" />
                  ) : user?.name ? (
                    user.name[0].toUpperCase()
                  ) : (
                    <User className="w-6 h-6 text-stone-500" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-stone-900 text-base">
                      {user?.name || (user ? 'Registered Member' : 'Guest Player')}
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      {user && !user.isDemo ? 'Verified' : 'Guest'}
                    </span>
                  </div>
                  <div className="text-xs text-stone-500 font-mono flex items-center gap-2 mt-1">
                    <span>UID: {user?.uid || 'Guest'}</span>
                    <span aria-hidden="true">·</span>
                    <span>VIP Tier {vipProgress.currentLevel}</span>
                    {user?.email && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[180px]">{user.email}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {user && !user.isDemo ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="h-9 px-3.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-stone-500" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setIsAuthOpen(true);
                    }}
                    className="h-9 px-4 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In / Register</span>
                  </button>
                )}
              </div>
            </div>

            {/* Account Security & Verification Card */}
            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-stone-700" />
                  <span className="text-xs font-bold text-stone-900">Security & Account Verification</span>
                </div>
                <span className="text-[11px] font-semibold text-stone-500">
                  {user && !user.isDemo ? 'Active Session' : 'Guest Session'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60 text-xs">
                  <div className="text-stone-400 font-medium text-[11px]">Authentication</div>
                  <div className="font-semibold text-stone-800 mt-0.5 truncate">
                    {user?.email ? (user.email.includes('gmail') ? 'Google Verified' : 'Email Verified') : 'Unauthenticated'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60 text-xs">
                  <div className="text-stone-400 font-medium text-[11px]">Data Encryption</div>
                  <div className="font-semibold text-stone-800 mt-0.5">256-Bit SSL Protected</div>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60 text-xs">
                  <div className="text-stone-400 font-medium text-[11px]">Withdrawals</div>
                  <div className="font-semibold text-stone-800 mt-0.5">Instant UPI / IMPS</div>
                </div>
              </div>

              <p className="text-[11px] text-stone-400 pt-1">
                All rounds, bet slips, and balance settlements are permanently ledgered and secured against your account ID.
              </p>
            </div>

            {/* VIP Turnover Progress Meter */}
            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-bold text-stone-900">VIP Loyalty Progress</span>
                </div>
                <span className="text-xs font-mono font-semibold text-stone-500">
                  VIP {vipProgress.currentLevel} → VIP {vipProgress.nextLevel}
                </span>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-stone-900 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(4, Math.min(100, vipProgress.progressPercent))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-stone-500 pt-0.5">
                  <span>Current Turnover: ₹{vipProgress.totalVolume.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  <span>Target: ₹{vipProgress.nextTierTarget.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Toggle VIP Roadmap */}
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setShowVipRoadmap(!showVipRoadmap);
                }}
                className="w-full py-2 px-3 rounded-lg bg-stone-50 hover:bg-stone-100 text-stone-700 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-stone-200/80"
              >
                <Award className="w-3.5 h-3.5 text-stone-500" />
                <span>{showVipRoadmap ? 'Hide Tier Roadmap' : 'View All 10 VIP Tiers & Perks'}</span>
                {showVipRoadmap ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showVipRoadmap && (
                <div className="space-y-1.5 pt-2 border-t border-stone-100 animate-in fade-in duration-150">
                  <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                    {VIP_TIERS.map((tier) => {
                      const isCurrent = vipProgress.currentLevel === tier.level;
                      const isCompleted = vipProgress.totalVolume >= tier.minVolume;
                      return (
                        <div
                          key={tier.level}
                          className={`p-2.5 rounded-lg text-xs flex items-center justify-between border transition-colors ${
                            isCurrent
                              ? 'bg-stone-900 text-white border-stone-900 font-semibold'
                              : isCompleted
                              ? 'bg-stone-50 border-stone-200 text-stone-700'
                              : 'bg-white border-stone-100 text-stone-400'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold">VIP {tier.level}</span>
                            <span className="text-[11px] opacity-80">{tier.bonus}</span>
                          </div>
                          <span className="font-mono text-[11px]">
                            {tier.minVolume === 0 ? 'Free' : `₹${tier.minVolume.toLocaleString()}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Wallet Balance & Recent Transactions */}
            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div>
                  <div className="text-xs text-stone-500 font-medium">Available Wallet Balance</div>
                  <div className="text-2xl font-bold font-mono text-stone-900 mt-0.5 tabular-nums">
                    ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenDeposit}
                    className="h-9 px-3.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
                  >
                    Deposit
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenWithdraw}
                    className="h-9 px-3 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-800 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Withdraw
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-stone-800 mb-2">Recent Transactions</div>
                {transactions.length === 0 ? (
                  <div className="py-6 text-center text-xs text-stone-400">
                    No transactions recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {transactions.slice(0, 6).map((tx) => (
                      <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-medium text-stone-800 capitalize">{tx.details}</div>
                          <div className="text-[11px] text-stone-400 font-mono mt-0.5">
                            {new Date(tx.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                        <div
                          className={`font-mono font-bold tabular-nums ${
                            tx.type === 'deposit' || tx.type === 'bet_payout'
                              ? 'text-emerald-700'
                              : 'text-stone-600'
                          }`}
                        >
                          {tx.type === 'deposit' || tx.type === 'bet_payout' ? '+' : '-'}₹
                          {tx.amount.toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 3. Mobile Floating Bottom Navigation Bar (Hidden on Desktop) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200/90 px-3 py-2 shadow-sm">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1">
          {[
            { id: 'home', label: 'Game', icon: Home },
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
                className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
                  isActive ? 'text-stone-900 font-bold' : 'text-stone-400 hover:text-stone-700 font-medium'
                }`}
              >
                <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-stone-900 scale-105' : ''}`} />
                <span className="text-[10px] tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 4. Global Modals & Drawers */}
      <BetSlipModal
        isOpen={isBetSlipOpen}
        onClose={() => setIsBetSlipOpen(false)}
        category={selectedCategory}
        target={selectedTarget}
        walletBalance={balance}
        initialMultiplier={initialMultiplier}
        isAuthenticated={Boolean(user)}
        onRequireAuth={() => requireAuthForAction('Please sign in or create an account to place this bet.')}
        onConfirmBet={handleConfirmBet}
        onOpenDeposit={handleOpenDeposit}
      />

      <DepositModal
        isOpen={isDepositOpen}
        onClose={() => setIsDepositOpen(false)}
        onDepositSuccess={handleDepositSuccess}
      />

      <WithdrawModal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        walletBalance={balance}
        onWithdrawSuccess={handleWithdrawSuccess}
      />

      <RoundResultModal
        isOpen={isResultOpen}
        onClose={() => setIsResultOpen(false)}
        result={latestRoundResult}
        userRoundBets={userBets.filter((b) => b.roundId === latestRoundResult?.roundId)}
      />

      <HowToPlayModal
        isOpen={isHowToPlayOpen}
        onClose={() => setIsHowToPlayOpen(false)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        promptNotice={authNoticeMessage}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthNoticeMessage('');
        }}
        onAuthSuccess={(authenticatedUser) => {
          setUser(authenticatedUser);
          setAuthNoticeMessage('');
          syncUserWithDatabase(authenticatedUser.id);
        }}
      />
    </div>
  );
}

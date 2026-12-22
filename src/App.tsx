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
  HelpCircle,
  Flame,
  Plus,
  ArrowDownToLine,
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
  clearUserSessionStorage,
  UserBetRecord,
  WalletTransaction,
} from './utils/storage';
import {
  getBetPeriodId,
  groupTransactionsByRound,
  mergeBetRecords,
  settlePendingBetsFromResults,
  TransactionPill,
} from './utils/ledger';
import { getAvatarInitial } from './utils/upi';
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
import { AdminApprovalPanel } from './components/AdminApprovalPanel';
import { useIsMobile } from './hooks/useMediaQuery';
import {
  getActiveUser,
  logoutUser,
  subscribeToAuthChanges,
  AppUserProfile,
  fetchUserWalletAndProfile,
  recordBetInSupabase,
  settleBetInSupabase,
  fetchUserTransactionsFromSupabase,
  recordRoundInSupabase,
  fetchRoundsFromSupabase,
  fetchUserBetsFromSupabase,
  fetchAuthoritativeGameState,
  placeBetOnServer,
  consumeOAuthErrorFromUrl,
  inspectAuthCallbackInUrl,
  cleanAuthCallbackUrl,
} from './lib/supabase';

export default function App() {
  // 1. User-scoped state starts empty/zero until auth is confirmed
  const [balance, setBalance] = useState<number>(0);
  const [totalBetVolume, setTotalBetVolume] = useState<number>(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [history, setHistory] = useState<RoundResult[]>(() => loadHistory());
  const [userBets, setUserBets] = useState<UserBetRecord[]>([]);
  const [manualRequests, setManualRequests] = useState<Array<{
    id: string;
    kind: 'deposit' | 'withdraw';
    amount: number;
    status: string;
    upiPhone?: string;
    upiId?: string;
    utr?: string;
    createdAt: string;
  }>>([]);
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
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup' | 'recovery'>('signin');
  const [authNoticeMessage, setAuthNoticeMessage] = useState<string>('');
  const [authSuccessBanner, setAuthSuccessBanner] = useState<string>('');
  const [isDepositOpen, setIsDepositOpen] = useState<boolean>(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState<boolean>(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState<boolean>(false);
  const [isResultOpen, setIsResultOpen] = useState<boolean>(false);
  const [latestRoundResult, setLatestRoundResult] = useState<RoundResult | null>(null);

  const isMobile = useIsMobile();

  const fetchMyManualRequests = async (userId: string) => {
    try {
      const res = await fetch(`/api/manual-requests/${encodeURIComponent(userId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.success && Array.isArray(data.requests)) {
          setManualRequests(data.requests);
        }
      }
    } catch {
      // ignore network fallback
    }
  };

  const clearClientSessionState = () => {
    clearUserSessionStorage();
    setUser(null);
    setBalance(0);
    setTotalBetVolume(0);
    setTransactions([]);
    setUserBets([]);
    setCurrentRoundUserBets([]);
    setManualRequests([]);
    setIsDepositOpen(false);
    setIsWithdrawOpen(false);
    setIsBetSlipOpen(false);
  };

  const hydrateLocalUserCache = () => {
    setBalance(loadWalletBalance());
    setTotalBetVolume(loadTotalBetVolume());
    setTransactions(loadTransactions());
    setUserBets(loadUserBets());
  };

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
        setUserBets((prev) => {
          const merged = mergeBetRecords(prev, remoteBets);
          const settled = settlePendingBetsFromResults(merged, roundStateRef.current.history);
          saveUserBets(settled.updated);
          return settled.updated;
        });
      }
      await fetchMyManualRequests(userId);
      const remoteRounds = await fetchRoundsFromSupabase();
      if (remoteRounds && remoteRounds.length > 0) {
        setHistory(remoteRounds);
        saveHistory(remoteRounds);
        setUserBets((prev) => {
          const settled = settlePendingBetsFromResults(prev, remoteRounds);
          if (settled.changed) {
            saveUserBets(settled.updated);
          }
          return settled.updated;
        });
      }
    } catch (err) {
      console.warn('Sync with Supabase failed:', err);
    }
  };

  useEffect(() => {
    const callbackInfo = inspectAuthCallbackInUrl();
    const oauthErr = consumeOAuthErrorFromUrl();
    if (oauthErr) {
      setAuthNoticeMessage(`Authentication error: ${oauthErr}`);
      setAuthModalTab('signin');
      setIsAuthOpen(true);
    }

    getActiveUser().then((initialUser) => {
      if (initialUser) {
        setUser(initialUser);
        hydrateLocalUserCache();
        syncUserWithDatabase(initialUser.id);
        if (callbackInfo.type === 'signup') {
          setAuthSuccessBanner('Email confirmed! Welcome to 5XBET — your ₹100 welcome credit is ready.');
        }
      } else {
        clearClientSessionState();
      }
      if (callbackInfo.hasTokens || callbackInfo.hasCode) {
        cleanAuthCallbackUrl();
      }
      if (callbackInfo.type === 'recovery' && initialUser) {
        setAuthModalTab('recovery');
        setAuthNoticeMessage('Reset link verified. Enter your new password below.');
        setIsAuthOpen(true);
      }
    });

    const unsubscribe = subscribeToAuthChanges(
      (updatedUser) => {
        if (updatedUser) {
          setUser(updatedUser);
          hydrateLocalUserCache();
          syncUserWithDatabase(updatedUser.id);
        } else {
          clearClientSessionState();
        }
      },
      () => {
        setAuthModalTab('recovery');
        setAuthNoticeMessage('Reset link verified. Enter your new password below.');
        setIsAuthOpen(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    sounds.playClick();
    await logoutUser();
    clearClientSessionState();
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

        // Settle any pending bets whose round appears in server recentResults (even if a poll tick was skipped)
        if (state.recentResults && state.recentResults.length > 0) {
          const settled = settlePendingBetsFromResults(
            roundStateRef.current.userBets,
            state.recentResults
          );
          if (settled.changed) {
            setUserBets(settled.updated);
            saveUserBets(settled.updated);
          }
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
        periodId: current.currentRoundId,
        selection: `${ub.category}: ${String(ub.target)}`,
        stake: ub.amount,
        payout,
        netProfit: payout - ub.amount,
        winningNumber: winningNum,
        status: isWin ? 'WON' : 'LOST',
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
        roundId: current.currentRoundId,
        timestamp: Date.now(),
        details: `Win payout for Round #${current.currentRoundId}`,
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
    let serverBetId: string | undefined;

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
        if (serverRes.betId) {
          serverBetId = String(serverRes.betId);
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

    const now = Date.now();
    const newRecord: UserBetRecord = {
      id: serverBetId || `bet_${now}_${Math.random().toString(36).slice(2, 6)}`,
      roundId: currentRoundId,
      periodId: currentRoundId,
      category,
      target,
      selection: `${category}: ${String(target)}`,
      amount: totalAmount,
      stake: totalAmount,
      multiplier,
      potentialPayout: totalAmount * multiplier,
      payout: 0,
      payoutAmount: 0,
      netProfit: 0,
      placedAt: now,
      timestamp: now,
      status: 'PENDING',
    };

    setCurrentRoundUserBets((prev) => [newRecord, ...prev]);
    setUserBets((prev) => {
      const updated = [newRecord, ...prev.filter((b) => b.id !== newRecord.id)];
      saveUserBets(updated);
      return updated;
    });

    const tx: WalletTransaction = {
      id: `tx_${now}`,
      type: 'bet_deduct',
      amount: totalAmount,
      balanceAfter: newBal,
      roundId: currentRoundId,
      timestamp: now,
      details: `Stake placed on ${category} [${target}] for Round #${currentRoundId}`,
    };
    setTransactions((prev) => {
      const newTxList = [tx, ...prev];
      saveTransactions(newTxList);
      return newTxList;
    });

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

  // Manual UPI request submission refreshes the pending list without altering balance
  const handleManualRequestSubmitted = () => {
    if (user) {
      void fetchMyManualRequests(user.id);
    }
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
    <div className="min-h-screen bg-[#f0f4f9] text-slate-900 dark:bg-[#081324] dark:text-white flex flex-col font-sans selection:bg-[#00a3ff] selection:text-white transition-colors duration-200">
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
        {authSuccessBanner && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{authSuccessBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthSuccessBanner('')}
              className="text-emerald-700 dark:text-emerald-300 hover:underline font-bold cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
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
              {/* 5XBET Cinematic Hero Arena Marquee Spotlight */}
              <div className="relative rounded-2xl overflow-hidden border border-[#2b598f] shadow-[0_12px_36px_rgba(0,0,0,0.5)] bg-[#0a182c]">
                <div className="relative h-44 lg:h-48 w-full overflow-hidden">
                  <img
                    src="/src/assets/images/hero_arena_banner_1794383973677.jpg"
                    alt="5XBET Live Sportsbook Arena"
                    className="w-full h-full object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                  {/* Deep futuristic gradient scrim */}
                  <div className="absolute inset-0 bg-gradient-to-r from-[#071324] via-[#091b33]/90 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09182b] via-transparent to-black/30" />

                  {/* Banner Content */}
                  <div className="absolute inset-0 p-5 lg:p-6 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex h-2.5 w-2.5 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,1)]"></span>
                        </span>
                        <span className="text-[11px] font-black uppercase tracking-widest text-[#00e5ff] drop-shadow-sm">
                          5XBET ROYALE LIVE MATCH
                        </span>
                        <span className="text-white/40 text-xs">·</span>
                        <span className="text-[11px] font-mono text-amber-300 font-bold bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded-full">
                          9.00x MAX ODDS
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsHowToPlayOpen(true)}
                        className="h-7 px-3 rounded-lg bg-black/60 hover:bg-black/80 text-white font-bold text-xs flex items-center gap-1.5 border border-white/20 transition-all cursor-pointer backdrop-blur-xs"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-[#00e5ff]" />
                        <span>Game Rules</span>
                      </button>
                    </div>

                    <div className="space-y-1">
                      <h2 className="text-2xl lg:text-3xl font-black italic tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                        WinGo 1-Minute Live Prediction Arena
                      </h2>
                      <p className="text-xs lg:text-sm text-cyan-100/90 font-medium max-w-xl drop-shadow-sm">
                        Real-time 60s rounds · Server-synchronized risk minimization · Instant UPI settlements with ₹100 starting bonus.
                      </p>
                    </div>

                    {/* Live winners scrolling ticker */}
                    <div className="flex items-center gap-4 text-xs bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 w-fit">
                      <div className="flex items-center gap-1.5 text-amber-300 font-black">
                        <Flame className="w-3.5 h-3.5" />
                        <span>LIVE HITS:</span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-mono text-slate-200">
                        <span>🔥 @vip_904 won <strong className="text-emerald-400">₹4,500</strong> on Violet</span>
                        <span className="text-white/20">|</span>
                        <span>⚡ @lucky_7 hit <strong className="text-cyan-300">#7</strong> (9.00x)</span>
                        <span className="text-white/20">|</span>
                        <span>🏆 Mega Round Pool: <strong className="text-amber-300">₹2,84,000+</strong></span>
                      </div>
                    </div>
                  </div>
                </div>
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
                    isAuthenticated={Boolean(user)}
                    onRequireAuth={() => requireAuthForAction('Please sign in or create an account to view your bets.')}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 2: ACTIVITY & REWARDS */}
        {activeNavTab === 'activity' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black italic tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Activity & Prediction Rewards</span>
                  <span className="text-xs bg-blue-500/10 text-blue-600 dark:bg-[#00e5ff]/20 dark:text-[#00e5ff] px-2.5 py-0.5 rounded-full font-bold border border-blue-500/30 dark:border-[#00e5ff]/40">
                    LIVE CHALLENGES
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-cyan-200/80 mt-1">
                  Complete prediction streaks and earn automated turnover bonuses credited directly to your wallet.
                </p>
              </div>
            </div>

            <div className="bg-white border-2 border-slate-200/90 shadow-[0_8px_30px_rgba(0,30,80,0.06)] text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:via-[#10243e] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-300 pb-3 border-b border-slate-200 dark:border-[#214775]">
                <Trophy className="w-4 h-4 text-amber-500 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                <span>Active Win Milestones</span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-[#1f4777]/70">
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Daily 5-Streak Predictor</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-400 dark:border-emerald-500/50 px-2 py-0.5 rounded font-black">
                        HOT
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">Win 5 color predictions consecutively in one session.</p>
                  </div>
                  <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                    <span className="font-mono font-black text-base text-emerald-600 dark:text-emerald-400">+₹2,500</span>
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setActiveNavTab('home');
                      }}
                      className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#0099ff] to-[#0077cc] hover:from-[#1aa3ff] hover:to-[#0088e6] text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md"
                    >
                      Play Streak
                    </button>
                  </div>
                </div>

                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Super 9.00x Digit Hunter</span>
                      <span className="text-[10px] bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-400 dark:border-purple-500/50 px-2 py-0.5 rounded font-black">
                        9.00x
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">Hit any exact single digit (0–9) on an active 60-second round.</p>
                  </div>
                  <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                    <span className="font-mono font-black text-base text-amber-600 dark:text-amber-300">+₹10,000 Pool</span>
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setActiveNavTab('home');
                      }}
                      className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#8bc53f] to-[#6ea32f] hover:from-[#9de340] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md"
                    >
                      Hunt Digit
                    </button>
                  </div>
                </div>

                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-extrabold text-base text-slate-900 dark:text-white">High Roller Turnover Volume</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">Accumulate ₹50,000 in lifetime betting turnover.</p>
                  </div>
                  <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-center gap-1.5 shrink-0">
                    <span className="font-mono font-black text-sm text-blue-600 dark:text-cyan-300">VIP Tier 3 Milestone</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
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
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black italic tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Agency & High-Roller Club</span>
                  <span className="text-xs bg-amber-500/10 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300 px-2.5 py-0.5 rounded-full font-bold border border-amber-500/30 dark:border-amber-400/40">
                    1.2% REBATE
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-cyan-200/80 mt-1">
                  Invite players and earn recurring turnover rebates credited authoritatively every round.
                </p>
              </div>
            </div>

            {/* VIP High Roller Showcase Card */}
            <div className="relative rounded-2xl overflow-hidden border border-[#2b598f] shadow-2xl bg-gradient-to-r from-[#0c1c33] via-[#10243e] to-[#0a182c]">
              <div className="grid grid-cols-1 md:grid-cols-12 items-center">
                <div className="md:col-span-5 p-4 sm:p-6 flex items-center justify-center">
                  <img
                    src="/src/assets/images/vip_royale_card_1794383972329.jpg"
                    alt="VIP Royale High Roller Card"
                    className="w-full max-w-[280px] rounded-xl shadow-2xl border border-amber-400/30 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="md:col-span-7 p-5 sm:p-6 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-300 tracking-wider">
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span>Exclusive VIP Partner Program</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white italic">
                    Earn Up to 1.2% Real-Time Volume Rebate
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Every stake placed by your invited players generates lifetime automatic cashback. Settlements occur simultaneously with round conclusion.
                  </p>
                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={copyReferralLink}
                      className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#8bc53f] to-[#71a62d] hover:from-[#9de340] text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-lg"
                    >
                      {copiedInvite ? <Check className="w-4 h-4 text-slate-950" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedInvite ? 'Copied Link!' : 'Copy Partner Invite Link'}</span>
                    </button>
                    <span className="font-mono text-xs text-cyan-300 font-bold bg-[#081526] px-3 py-2 rounded-lg border border-[#1e4270]">
                      Code: 4728097
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stat Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border-2 border-slate-200/90 shadow-sm text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Total Rebate Earned</div>
                <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                  ₹14,850.00
                </div>
              </div>
              <div className="bg-white border-2 border-slate-200/90 shadow-sm text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Referred Players</div>
                <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white mt-1 tabular-nums">
                  28 Active
                </div>
              </div>
              <div className="bg-white border-2 border-slate-200/90 shadow-sm text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Commission Tier</div>
                <div className="text-2xl sm:text-3xl font-black font-mono text-amber-600 dark:text-amber-300 mt-1">
                  1.2% Volume
                </div>
              </div>
            </div>

            {/* Tier Table */}
            <div className="bg-white border-2 border-slate-200/90 shadow-sm text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-300">Turnover Rebate Tiers</div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 dark:bg-[#091526] dark:text-slate-300 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-[#214775]">
                    <tr>
                      <th className="py-3 px-3">Partner Level</th>
                      <th className="py-3 px-3">Monthly Player Volume</th>
                      <th className="py-3 px-3 text-right">Rebate %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#1f4777]/50 font-mono">
                    <tr className="hover:bg-slate-50 dark:hover:bg-[#132c4d]/50 transition-colors">
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">Tier 1 Partner</td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">₹0 – ₹1,00,000</td>
                      <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-black">0.6%</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-[#132c4d]/50 transition-colors">
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">Tier 2 Partner</td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">₹1,00,001 – ₹5,00,000</td>
                      <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-black">0.8%</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-[#132c4d]/50 transition-colors">
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">Tier 3 Partner</td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">₹5,00,001 – ₹20,00,000</td>
                      <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-black">1.0%</td>
                    </tr>
                    <tr className="hover:bg-slate-50 dark:hover:bg-[#132c4d]/50 transition-colors bg-amber-50/50 dark:bg-[#0f2847]/40">
                      <td className="py-3 px-3 font-black text-amber-700 dark:text-amber-300">Master Partner</td>
                      <td className="py-3 px-3 text-slate-800 dark:text-slate-200">₹20,00,000+</td>
                      <td className="py-3 px-3 text-right text-amber-700 dark:text-amber-300 font-black">1.2%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 4: ACCOUNT & PROFILE */}
        {activeNavTab === 'account' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black italic tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <span>Account & VIP Membership</span>
                <span className="text-xs bg-[#8bc53f]/20 text-[#608b28] dark:text-[#8bc53f] px-2.5 py-0.5 rounded-full font-bold border border-[#8bc53f]/40">
                  VIP LEVEL {vipProgress.currentLevel}
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-cyan-200/80 mt-1">
                Manage your credentials, VIP turnover progression, and live wallet balance.
              </p>
            </div>

            {/* Profile Overview Card */}
            <div className="bg-white border-2 border-slate-200/90 shadow-sm text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:via-[#10243e] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#0099ff] to-[#0055b3] border-2 border-[#00c8ff]/50 flex items-center justify-center font-black text-xl text-white shadow-md shrink-0 select-none">
                  {user ? getAvatarInitial(user.name, user.email) : <User className="w-7 h-7 text-white" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-black text-slate-900 dark:text-white text-lg">
                      {user?.name || (user ? 'Registered Member' : 'Guest Player')}
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 border border-emerald-400 dark:border-emerald-500/50 text-[10px] font-black dark:text-emerald-300">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {user && !user.isDemo ? 'Verified Account' : user ? 'Demo Account' : 'Guest · Sign In Required'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-300 font-mono flex items-center gap-2 mt-1">
                    <span className="text-blue-600 dark:text-cyan-300 font-bold">UID: {user?.uid || 'Guest'}</span>
                    <span className="text-slate-300 dark:text-white/30">·</span>
                    <span className="text-amber-600 dark:text-amber-300 font-bold">VIP Tier {vipProgress.currentLevel}</span>
                    {user?.email && (
                      <>
                        <span className="text-slate-300 dark:text-white/30">·</span>
                        <span className="truncate max-w-[180px] text-slate-600 dark:text-slate-300">{user.email}</span>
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
                    className="h-9 px-4 rounded-xl border border-rose-300 dark:border-rose-500/40 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setIsAuthOpen(true);
                    }}
                    className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#0099ff] to-[#0077cc] hover:from-[#1aa3ff] text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-lg"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In / Register</span>
                  </button>
                )}
              </div>
            </div>

            {/* VIP Turnover Progress Meter */}
            <div className="bg-white border-2 border-slate-200/90 shadow-sm text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]" />
                  <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">VIP Loyalty Status</span>
                </div>
                <span className="text-xs font-mono font-black text-amber-600 dark:text-amber-300">
                  VIP {vipProgress.currentLevel} → VIP {vipProgress.nextLevel}
                </span>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="w-full h-2.5 bg-slate-100 dark:bg-[#081526] rounded-full overflow-hidden border border-slate-200 dark:border-[#1e4270] p-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 via-amber-500 to-[#8bc53f] rounded-full transition-all duration-500 shadow-sm"
                    style={{ width: `${Math.max(4, Math.min(100, vipProgress.progressPercent))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-300 pt-0.5">
                  <span>Turnover: <strong className="text-slate-900 dark:text-white">₹{vipProgress.totalVolume.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></span>
                  <span>Target: <strong className="text-blue-600 dark:text-cyan-300">₹{vipProgress.nextTierTarget.toLocaleString('en-IN')}</strong></span>
                </div>
              </div>

              {/* Toggle VIP Roadmap */}
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setShowVipRoadmap(!showVipRoadmap);
                }}
                className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-blue-600 dark:bg-[#091526] dark:hover:bg-[#132c4d] dark:text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-slate-200 dark:border-[#1e4270]"
              >
                <Award className="w-3.5 h-3.5 text-amber-500" />
                <span>{showVipRoadmap ? 'Hide Tier Roadmap' : 'View All 10 VIP Tiers & Perks'}</span>
                {showVipRoadmap ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showVipRoadmap && (
                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-[#1f4777] animate-in fade-in duration-150">
                  <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                    {VIP_TIERS.map((tier) => {
                      const isCurrent = vipProgress.currentLevel === tier.level;
                      const isCompleted = vipProgress.totalVolume >= tier.minVolume;
                      return (
                        <div
                          key={tier.level}
                          className={`p-2.5 rounded-xl text-xs flex items-center justify-between border transition-colors ${
                            isCurrent
                              ? 'bg-blue-50 text-blue-900 border-blue-400 dark:bg-gradient-to-r dark:from-[#173d6e] dark:to-[#205294] dark:text-white dark:border-[#00c8ff] font-bold shadow-xs'
                              : isCompleted
                              ? 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-[#091526] dark:border-[#1e4270] dark:text-slate-300'
                              : 'bg-slate-50/50 border-slate-100 text-slate-400 dark:bg-[#060f1c] dark:border-[#132845] dark:text-slate-500'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-600 dark:text-cyan-300">VIP {tier.level}</span>
                            <span className="text-[11px] opacity-90">{tier.bonus}</span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            {tier.minVolume === 0 ? 'Free' : `₹${tier.minVolume.toLocaleString()}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Wallet Balance & Instant Actions */}
            <div className="bg-white border-2 border-slate-200/90 shadow-sm text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#214775]">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Available Wallet Balance</div>
                  <div className="text-3xl font-black font-mono text-blue-600 dark:text-cyan-300 mt-0.5 tabular-nums">
                    ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleOpenDeposit}
                    className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#8bc53f] to-[#71a62d] hover:from-[#9de340] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    <span>Deposit Funds</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenWithdraw}
                    className="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-[#193d6b] dark:hover:bg-[#204d85] dark:text-white font-bold text-xs uppercase tracking-wider border border-slate-300 dark:border-[#2d64a6] transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <ArrowDownToLine className="w-4 h-4 text-blue-600 dark:text-cyan-300" />
                    <span>Withdraw</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-300 mb-2.5">Recent Transactions</div>
                {transactions.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No transactions recorded yet.
                  </div>
                ) : (() => {
                  const settledRoundIds = new Set(history.map((r) => r.roundId));
                  const groupedEntries = groupTransactionsByRound(transactions, {
                    settledRoundIds,
                    bets: userBets,
                  }).slice(0, 8);

                  const pillClass = (pill: TransactionPill | 'PENDING' | 'BREAK_EVEN') => {
                    switch (pill) {
                      case 'WIN':
                        return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-500/50';
                      case 'LOSS':
                        return 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-500/50';
                      case 'STAKE':
                        return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-500/40';
                      case 'REFUND':
                        return 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/80 dark:text-sky-300 dark:border-sky-500/50';
                      case 'DEPOSIT':
                        return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/80 dark:text-cyan-300 dark:border-cyan-500/40';
                      case 'WITHDRAW':
                        return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-500/40';
                      case 'BONUS':
                        return 'bg-lime-100 text-lime-800 border-lime-300 dark:bg-lime-950/80 dark:text-[#8bc53f] dark:border-lime-500/40';
                      case 'PENDING':
                        return 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-500/40';
                      default:
                        return 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-[#132b4d] dark:text-slate-300 dark:border-[#244c80]';
                    }
                  };

                  const fmtAmt = (val: number) =>
                    Math.abs(val).toLocaleString('en-IN', {
                      minimumFractionDigits: Math.abs(val % 1) > 0.004 ? 2 : 0,
                      maximumFractionDigits: 2,
                    });

                  return (
                    <div className="space-y-2.5">
                      {groupedEntries.map((entry) => {
                        if (entry.kind === 'standalone') {
                          const { tx } = entry;
                          const isCredit = tx.type === 'deposit' || tx.type === 'bet_payout' || tx.type === 'refund' || tx.type === 'bonus';
                          return (
                            <div
                              key={entry.key}
                              className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-[#1f4777] dark:bg-[#0b192c] flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider ${pillClass(tx.pill)}`}>
                                    {tx.pill}
                                  </span>
                                  <span className="font-bold text-slate-900 dark:text-white font-sans truncate">
                                    {tx.details}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                  {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                              <span
                                className={`font-mono font-black tabular-nums shrink-0 ${
                                  isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {isCredit ? '+' : '-'}₹{fmtAmt(tx.amount)}
                              </span>
                            </div>
                          );
                        }

                        const statusLabel = entry.roundStatus === 'BREAK_EVEN' ? 'EVEN' : entry.roundStatus;
                        return (
                          <div
                            key={entry.key}
                            data-testid="tx-round-group"
                            className="rounded-xl border border-slate-200 bg-slate-50/60 dark:border-[#1f4777] dark:bg-[#0b192c] overflow-hidden text-xs"
                          >
                            {/* Round Summary Header */}
                            <div className="px-3 py-2 bg-slate-100/90 dark:bg-[#10243e] border-b border-slate-200 dark:border-[#1f4777] flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-black text-slate-800 dark:text-white">
                                  Period #{entry.roundId}
                                </span>
                                <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider ${pillClass(entry.roundStatus)}`}>
                                  {statusLabel}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                                <span className="text-slate-600 dark:text-slate-300">
                                  Stake <strong className="text-slate-900 dark:text-white">₹{fmtAmt(entry.totalStake)}</strong>
                                </span>
                                <span className="text-slate-600 dark:text-slate-300">
                                  Payout <strong className="text-emerald-700 dark:text-emerald-400">₹{fmtAmt(entry.totalPayout + entry.totalRefund)}</strong>
                                </span>
                                <span
                                  className={`font-black ${
                                    entry.roundStatus === 'PENDING'
                                      ? 'text-amber-600 dark:text-amber-300'
                                      : entry.netPnL > 0
                                      ? 'text-emerald-700 dark:text-[#8bc53f]'
                                      : entry.netPnL < 0
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : 'text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {entry.roundStatus === 'PENDING'
                                    ? 'Net Pending'
                                    : `Net ${entry.netPnL > 0 ? '+' : entry.netPnL < 0 ? '-' : ''}₹${fmtAmt(entry.netPnL)}`}
                                </span>
                              </div>
                            </div>

                            {/* Individual Round Ledger Rows */}
                            <div className="divide-y divide-slate-200/70 dark:divide-[#1f4777]/40 px-3">
                              {entry.items.map((item) => {
                                const isCredit = item.type === 'bet_payout' || item.type === 'refund';
                                return (
                                  <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                                    <div className="min-w-0 flex items-center gap-1.5">
                                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider shrink-0 ${pillClass(item.pill)}`}>
                                        {item.pill}
                                      </span>
                                      <span className="text-slate-700 dark:text-slate-200 font-sans truncate">
                                        {item.details}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 font-mono">
                                      <span className="text-[10px] text-slate-400 hidden sm:inline">
                                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </span>
                                      <span
                                        className={`font-bold tabular-nums ${
                                          isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                        }`}
                                      >
                                        {isCredit ? '+' : '-'}₹{fmtAmt(item.amount)}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Manual UPI Requests Status */}
              {user && manualRequests.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-[#214775] space-y-2">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-300">
                    UPI Deposit / Withdrawal Requests
                  </div>
                  <div className="space-y-1.5">
                    {manualRequests.slice(0, 8).map((mr) => (
                      <div
                        key={mr.id}
                        className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 dark:border-[#1f4777] dark:bg-[#0b192c] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-black uppercase text-[10px] text-slate-700 dark:text-slate-200">
                              {mr.kind}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase ${
                                mr.status === 'PENDING'
                                  ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-500/40'
                                  : mr.status === 'APPROVED'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-500/40'
                                  : 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-500/40'
                              }`}
                            >
                              {mr.status}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {mr.id}
                            </span>
                          </div>
                          {mr.upiId && (
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                              To: {mr.upiId}
                            </div>
                          )}
                        </div>
                        <span className="font-mono font-black text-slate-900 dark:text-white shrink-0">
                          ₹{mr.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <AdminApprovalPanel
              onBalanceChanged={() => {
                if (user) {
                  void syncUserWithDatabase(user.id);
                }
              }}
            />
          </div>
        )}
      </main>

      {/* 3. Mobile Floating Bottom Navigation Bar (Hidden on Desktop) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#09172c]/95 backdrop-blur-lg border-t border-slate-200 dark:border-[#1e4270] px-3 py-2 shadow-2xl">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1">
          {[
            { id: 'home', label: 'Match Arena', icon: Home },
            { id: 'activity', label: 'Rewards', icon: Trophy },
            { id: 'promotion', label: 'VIP Club', icon: Gift },
            { id: 'account', label: 'Profile', icon: User },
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
                className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all cursor-pointer relative ${
                  isActive
                    ? 'text-blue-600 dark:text-[#00e5ff] font-black'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold'
                }`}
              >
                {isActive && (
                  <span className="absolute -top-1 w-6 h-1 rounded-full bg-blue-600 dark:bg-[#00e5ff] shadow-sm" />
                )}
                <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'stroke-[2.5]' : ''}`} />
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
        user={user}
        onRequestSubmitted={handleManualRequestSubmitted}
      />

      <WithdrawModal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        walletBalance={balance}
        user={user}
        onRequestSubmitted={handleManualRequestSubmitted}
      />

      <RoundResultModal
        isOpen={isResultOpen}
        onClose={() => setIsResultOpen(false)}
        result={latestRoundResult}
        userRoundBets={userBets.filter(
          (b) => Boolean(latestRoundResult?.roundId) && getBetPeriodId(b) === latestRoundResult?.roundId
        )}
      />

      <HowToPlayModal
        isOpen={isHowToPlayOpen}
        onClose={() => setIsHowToPlayOpen(false)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        initialTab={authModalTab}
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

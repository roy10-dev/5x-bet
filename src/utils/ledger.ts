import { RoundResult, checkBetWin } from '../game/rules';
import { BetSlipStatus, UserBetRecord, WalletTransaction } from './storage';

export const MIN_DEPOSIT_INR = 100;
export const MAX_DEPOSIT_INR = 100000;
const MAX_DEMO_DEPOSIT_INR = 100000000; // ₹10 crore safe ceiling even in demo mode

export function normalizeBetStatus(status?: string): BetSlipStatus {
  const upper = (status || '').toUpperCase();
  if (upper === 'WON') return 'WON';
  if (upper === 'LOST') return 'LOST';
  if (upper === 'REFUNDED') return 'REFUNDED';
  return 'PENDING';
}

export function isPendingBet(bet: Pick<UserBetRecord, 'status'>): boolean {
  return normalizeBetStatus(bet.status) === 'PENDING';
}

export function getBetPeriodId(bet: Pick<UserBetRecord, 'periodId' | 'roundId'>): string {
  return bet.periodId || bet.roundId || '';
}

export function getBetStake(bet: Pick<UserBetRecord, 'stake' | 'amount'>): number {
  const raw = typeof bet.stake === 'number' ? bet.stake : bet.amount;
  return Number.isFinite(raw) ? raw : 0;
}

export function getBetPayout(bet: Pick<UserBetRecord, 'payout' | 'payoutAmount'>): number {
  const raw = typeof bet.payout === 'number' ? bet.payout : bet.payoutAmount;
  return Number.isFinite(raw) ? Number(raw) : 0;
}

export function getBetTimestamp(bet: Pick<UserBetRecord, 'timestamp' | 'placedAt'>): number {
  const raw = typeof bet.timestamp === 'number' ? bet.timestamp : bet.placedAt;
  return Number.isFinite(raw) ? Number(raw) : 0;
}

export function formatBetSelection(
  bet: Pick<UserBetRecord, 'selection' | 'category' | 'target'>
): string {
  if (bet.selection && bet.selection.trim().length > 0) return bet.selection;
  return `${bet.category}: ${String(bet.target)}`;
}

export function getBetNetProfit(bet: UserBetRecord): number {
  const status = normalizeBetStatus(bet.status);
  const stake = getBetStake(bet);
  if (status === 'REFUNDED') return 0;
  if (status === 'PENDING') return 0;
  if (typeof bet.netProfit === 'number' && Number.isFinite(bet.netProfit)) {
    return bet.netProfit;
  }
  const payout = getBetPayout(bet);
  return payout - stake;
}

export function normalizeBetRecord(bet: UserBetRecord): UserBetRecord {
  const status = normalizeBetStatus(bet.status);
  const periodId = getBetPeriodId(bet);
  const stake = getBetStake(bet);
  const payout = getBetPayout(bet);
  const timestamp = getBetTimestamp(bet);
  const selection = formatBetSelection(bet);
  const netProfit =
    status === 'PENDING' ? 0 : status === 'REFUNDED' ? 0 : payout - stake;

  return {
    ...bet,
    roundId: bet.roundId || periodId,
    periodId,
    selection,
    stake,
    amount: bet.amount ?? stake,
    payout,
    payoutAmount: payout,
    netProfit,
    timestamp,
    placedAt: bet.placedAt || timestamp,
    status,
    won: status === 'WON' ? true : status === 'LOST' ? false : bet.won,
  };
}

/**
 * Merges remote Supabase bets with local session bets without wiping
 * locally placed slips that haven't synced or were placed in guest/demo mode.
 */
export function mergeBetRecords(
  localBets: UserBetRecord[],
  remoteBets: UserBetRecord[]
): UserBetRecord[] {
  const byId = new Map<string, UserBetRecord>();

  for (const local of localBets) {
    const normalized = normalizeBetRecord(local);
    byId.set(normalized.id, normalized);
  }

  for (const remote of remoteBets) {
    const normalizedRemote = normalizeBetRecord(remote);
    const existing = byId.get(normalizedRemote.id);
    if (!existing) {
      byId.set(normalizedRemote.id, normalizedRemote);
      continue;
    }

    const existingStatus = normalizeBetStatus(existing.status);
    const remoteStatus = normalizeBetStatus(normalizedRemote.status);

    // Keep settled state if either side is settled; prefer remote if both settled or remote transitioned from pending
    if (existingStatus === 'PENDING' && remoteStatus !== 'PENDING') {
      byId.set(normalizedRemote.id, {
        ...existing,
        ...normalizedRemote,
      });
    } else if (existingStatus !== 'PENDING' && remoteStatus === 'PENDING') {
      byId.set(normalizedRemote.id, existing);
    } else {
      byId.set(normalizedRemote.id, {
        ...normalizedRemote,
        ...existing,
      });
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => getBetTimestamp(b) - getBetTimestamp(a)
  );
}

/**
 * Settles all matching PENDING bets against any settled round result.
 * Uses the exact same payout formula as server.ts: (stake * 0.98) * multiplier.
 */
export function settlePendingBetsFromResults(
  bets: UserBetRecord[],
  results: RoundResult[]
): { updated: UserBetRecord[]; changed: boolean } {
  if (!results || results.length === 0 || !bets || bets.length === 0) {
    return { updated: bets, changed: false };
  }

  const resultMap = new Map<string, RoundResult>();
  for (const r of results) {
    if (r && r.roundId) {
      resultMap.set(r.roundId, r);
    }
  }

  let changed = false;
  const updated = bets.map((bet) => {
    if (!isPendingBet(bet)) return bet;
    const periodId = getBetPeriodId(bet);
    const outcome = resultMap.get(periodId);
    if (!outcome) return bet;

    changed = true;
    const stake = getBetStake(bet);
    const isWin = checkBetWin(bet.category, bet.target, outcome.winningNumber);
    const payout = isWin ? stake * 0.98 * (bet.multiplier || 2) : 0;
    const netProfit = payout - stake;
    const status: BetSlipStatus = isWin ? 'WON' : 'LOST';

    return {
      ...bet,
      roundId: periodId,
      periodId,
      selection: formatBetSelection(bet),
      stake,
      amount: bet.amount ?? stake,
      payout,
      payoutAmount: payout,
      netProfit,
      winningNumber: outcome.winningNumber,
      won: isWin,
      status,
      timestamp: getBetTimestamp(bet),
    };
  });

  return { updated, changed };
}

export interface RoundBetSummary {
  hasBets: boolean;
  totalStaked: number;
  totalPayout: number;
  totalRefund: number;
  netProfit: number;
  badge: 'WON' | 'LOST' | 'BREAK_EVEN' | 'NONE';
  wonCount: number;
  lostCount: number;
  refundCount: number;
}

export function computeRoundBetSummary(bets: UserBetRecord[]): RoundBetSummary {
  if (!bets || bets.length === 0) {
    return {
      hasBets: false,
      totalStaked: 0,
      totalPayout: 0,
      totalRefund: 0,
      netProfit: 0,
      badge: 'NONE',
      wonCount: 0,
      lostCount: 0,
      refundCount: 0,
    };
  }

  let totalStaked = 0;
  let totalPayout = 0;
  let totalRefund = 0;
  let wonCount = 0;
  let lostCount = 0;
  let refundCount = 0;

  for (const bet of bets) {
    const stake = getBetStake(bet);
    const payout = getBetPayout(bet);
    const status = normalizeBetStatus(bet.status);
    totalStaked += stake;

    if (status === 'WON') {
      totalPayout += payout;
      wonCount += 1;
    } else if (status === 'REFUNDED') {
      totalRefund += payout > 0 ? payout : stake;
      refundCount += 1;
    } else if (status === 'LOST') {
      lostCount += 1;
    }
  }

  const netProfit = totalPayout + totalRefund - totalStaked;
  // Treat tiny floating point residuals (< 0.005) as break even
  const roundedNet = Math.abs(netProfit) < 0.005 ? 0 : netProfit;
  const badge: RoundBetSummary['badge'] =
    roundedNet > 0 ? 'WON' : roundedNet < 0 ? 'LOST' : 'BREAK_EVEN';

  return {
    hasBets: true,
    totalStaked,
    totalPayout,
    totalRefund,
    netProfit: roundedNet,
    badge,
    wonCount,
    lostCount,
    refundCount,
  };
}

export type TransactionPill =
  | 'WIN'
  | 'LOSS'
  | 'STAKE'
  | 'REFUND'
  | 'DEPOSIT'
  | 'WITHDRAW'
  | 'BONUS';

export interface TaggedTransaction extends WalletTransaction {
  pill: TransactionPill;
  extractedRoundId: string | null;
}

export interface RoundTransactionGroup {
  kind: 'round';
  key: string;
  roundId: string;
  timestamp: number;
  totalStake: number;
  totalPayout: number;
  totalRefund: number;
  netPnL: number;
  roundStatus: 'WIN' | 'LOSS' | 'PENDING' | 'REFUND' | 'BREAK_EVEN';
  items: TaggedTransaction[];
}

export interface StandaloneTransactionEntry {
  kind: 'standalone';
  key: string;
  timestamp: number;
  tx: TaggedTransaction;
}

export type GroupedTransactionEntry =
  | RoundTransactionGroup
  | StandaloneTransactionEntry;

export function extractRoundIdFromTransaction(
  tx: Pick<WalletTransaction, 'roundId' | 'details' | 'referenceId'>
): string | null {
  if (tx.roundId && String(tx.roundId).trim().length > 0) {
    return String(tx.roundId).trim();
  }

  const sources = [tx.details || '', tx.referenceId || ''];
  for (const src of sources) {
    const hashMatch = src.match(/(?:Round|Period)\s*#(\d{6,})/i);
    if (hashMatch?.[1]) return hashMatch[1];

    const refMatch = src.match(/(?:win|round)_(\d{6,})(?:_|$)/i);
    if (refMatch?.[1]) return refMatch[1];
  }
  return null;
}

export function getTransactionPill(tx: WalletTransaction): TransactionPill {
  const detailsLower = (tx.details || '').toLowerCase();
  switch (tx.type) {
    case 'bet_payout':
      return 'WIN';
    case 'bet_deduct':
      return 'STAKE';
    case 'refund':
      return 'REFUND';
    case 'bonus':
      return 'BONUS';
    case 'withdraw':
      return 'WITHDRAW';
    case 'deposit':
      if (detailsLower.includes('welcome') || detailsLower.includes('bonus')) {
        return 'BONUS';
      }
      if (detailsLower.includes('refund')) {
        return 'REFUND';
      }
      return 'DEPOSIT';
    default:
      if (detailsLower.includes('refund')) return 'REFUND';
      if (detailsLower.includes('win')) return 'WIN';
      return 'DEPOSIT';
  }
}

export function groupTransactionsByRound(
  transactions: WalletTransaction[],
  options?: { settledRoundIds?: Set<string>; bets?: UserBetRecord[] }
): GroupedTransactionEntry[] {
  const settledRoundIds = new Set<string>(options?.settledRoundIds || []);
  const betsByRound = new Map<string, UserBetRecord[]>();

  if (options?.bets) {
    for (const bet of options.bets) {
      const pid = getBetPeriodId(bet);
      if (!pid) continue;
      const list = betsByRound.get(pid) || [];
      list.push(bet);
      betsByRound.set(pid, list);
      if (!isPendingBet(bet)) {
        settledRoundIds.add(pid);
      }
    }
  }

  const roundMap = new Map<string, RoundTransactionGroup>();
  const entries: GroupedTransactionEntry[] = [];

  for (const tx of transactions) {
    const extractedRoundId = extractRoundIdFromTransaction(tx);
    const pill = getTransactionPill(tx);
    const tagged: TaggedTransaction = {
      ...tx,
      pill,
      extractedRoundId,
    };

    const isRoundTx =
      extractedRoundId &&
      (pill === 'STAKE' || pill === 'WIN' || pill === 'REFUND' || pill === 'LOSS');

    if (!isRoundTx || !extractedRoundId) {
      entries.push({
        kind: 'standalone',
        key: `tx_${tx.id}`,
        timestamp: tx.timestamp,
        tx: tagged,
      });
      continue;
    }

    let group = roundMap.get(extractedRoundId);
    if (!group) {
      group = {
        kind: 'round',
        key: `round_${extractedRoundId}`,
        roundId: extractedRoundId,
        timestamp: tx.timestamp,
        totalStake: 0,
        totalPayout: 0,
        totalRefund: 0,
        netPnL: 0,
        roundStatus: 'PENDING',
        items: [],
      };
      roundMap.set(extractedRoundId, group);
      entries.push(group);
    }

    group.timestamp = Math.max(group.timestamp, tx.timestamp);
    group.items.push(tagged);

    const amt = Number(tx.amount) || 0;
    if (pill === 'STAKE') {
      group.totalStake += amt;
    } else if (pill === 'WIN') {
      group.totalPayout += amt;
    } else if (pill === 'REFUND') {
      group.totalRefund += amt;
    }
  }

  // Finalize per-round Net P&L and status pill
  for (const group of roundMap.values()) {
    group.items.sort((a, b) => b.timestamp - a.timestamp);

    const rawNet = group.totalPayout + group.totalRefund - group.totalStake;
    group.netPnL = Math.abs(rawNet) < 0.005 ? 0 : rawNet;

    const roundBets = betsByRound.get(group.roundId) || [];
    const hasPendingBet = roundBets.some((b) => isPendingBet(b));
    const isSettled = settledRoundIds.has(group.roundId) && !hasPendingBet;

    if (group.totalRefund > 0 && group.totalPayout === 0 && group.totalRefund >= group.totalStake) {
      group.roundStatus = 'REFUND';
    } else if (group.totalPayout > 0 && group.netPnL > 0) {
      group.roundStatus = 'WIN';
    } else if (isSettled) {
      if (group.netPnL > 0) group.roundStatus = 'WIN';
      else if (group.netPnL < 0) group.roundStatus = 'LOSS';
      else group.roundStatus = 'BREAK_EVEN';
    } else if (group.totalPayout > 0 && group.netPnL < 0) {
      group.roundStatus = 'LOSS';
    } else if (roundBets.length > 0 && roundBets.every((b) => normalizeBetStatus(b.status) === 'LOST')) {
      group.roundStatus = 'LOSS';
    } else {
      group.roundStatus = 'PENDING';
    }

    // If the round is settled with zero payout/refund, label stake items cleanly as LOSS for instant scanning
    if (group.roundStatus === 'LOSS' && group.totalPayout === 0 && group.totalRefund === 0) {
      group.items = group.items.map((item) =>
        item.pill === 'STAKE' ? { ...item, pill: 'LOSS' } : item
      );
    }
  }

  return entries.sort((a, b) => b.timestamp - a.timestamp);
}

export function validateDepositAmount(
  rawValue: string,
  isDemoMode: boolean
): { valid: boolean; amount: number; error: string | null } {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return {
      valid: false,
      amount: 0,
      error: 'Please enter a deposit amount.',
    };
  }

  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      amount: 0,
      error: 'Enter a valid whole rupee amount.',
    };
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return {
      valid: false,
      amount: 0,
      error: 'Enter a valid positive amount.',
    };
  }

  if (!isDemoMode) {
    if (parsed < MIN_DEPOSIT_INR) {
      return {
        valid: false,
        amount: parsed,
        error: `Minimum deposit is ₹${MIN_DEPOSIT_INR.toLocaleString('en-IN')}.`,
      };
    }
    if (parsed > MAX_DEPOSIT_INR) {
      return {
        valid: false,
        amount: parsed,
        error: `Maximum deposit is ₹${MAX_DEPOSIT_INR.toLocaleString('en-IN')} per transaction. Enable Demo Deposit Mode for larger test credits.`,
      };
    }
  } else if (parsed > MAX_DEMO_DEPOSIT_INR) {
    return {
      valid: false,
      amount: parsed,
      error: `Demo deposit limit is ₹${MAX_DEMO_DEPOSIT_INR.toLocaleString('en-IN')}.`,
    };
  }

  return { valid: true, amount: parsed, error: null };
}

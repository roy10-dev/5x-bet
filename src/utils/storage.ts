import { Bet, RoundResult } from '../game/rules';

export type WalletTransactionType =
  | 'deposit'
  | 'withdraw'
  | 'bet_deduct'
  | 'bet_payout'
  | 'refund'
  | 'bonus';

export interface WalletTransaction {
  id: string;
  type: WalletTransactionType;
  amount: number;
  balanceAfter: number;
  method?: string;
  details: string;
  roundId?: string;
  referenceId?: string;
  timestamp: number;
}

const STORAGE_KEYS = {
  BALANCE: 'wingo_wallet_balance_v2',
  USER_BETS: 'wingo_user_bets_v2',
  HISTORY: 'wingo_round_history_v1',
  TRANSACTIONS: 'wingo_transactions_v2',
  SOUND_ENABLED: 'wingo_sound_enabled_v1',
  BET_VOLUME: 'wingo_total_bet_volume_v2',
  ACTIVE_USER: 'wingo_active_user',
};

const DEFAULT_BALANCE = 0.0;
const DEFAULT_BET_VOLUME = 0.0;

export function clearUserSessionStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.BALANCE);
    localStorage.removeItem(STORAGE_KEYS.USER_BETS);
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.BET_VOLUME);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_USER);
  } catch {
    // ignore storage errors
  }
}

export function loadTotalBetVolume(): number {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.BET_VOLUME);
    if (val !== null) {
      const parsed = parseFloat(val);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_BET_VOLUME;
}

export function saveTotalBetVolume(volume: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.BET_VOLUME, volume.toFixed(2));
  } catch {
    // fallback
  }
}

export function loadWalletBalance(): number {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.BALANCE);
    if (val !== null) {
      const parsed = parseFloat(val);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_BALANCE;
}

export function saveWalletBalance(balance: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.BALANCE, balance.toFixed(2));
  } catch {
    // fallback
  }
}

export function loadTransactions(): WalletTransaction[] {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (val) return JSON.parse(val);
  } catch {
    // fallback
  }
  return [];
}

export function saveTransactions(transactions: WalletTransaction[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions.slice(0, 50)));
  } catch {
    // fallback
  }
}

export function loadHistory(): RoundResult[] {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (val) return JSON.parse(val);
  } catch {
    // fallback
  }
  // Initial seed matching the screenshot pattern!
  // In screenshot: 8 (red, big), 7 (green, big), 1 (green, small), 2 (red, small), 8 (red, big), 8 (red, big), 0 (violet-red, small), 5 (violet-green, big), 4 (red, small), 8 (red, big)
  const baseTime = Date.now() - 10 * 60 * 1000;
  const initialSeeds: Array<{ num: number; periodOffset: number }> = [
    { num: 8, periodOffset: 10 },
    { num: 7, periodOffset: 9 },
    { num: 1, periodOffset: 8 },
    { num: 2, periodOffset: 7 },
    { num: 8, periodOffset: 6 },
    { num: 8, periodOffset: 5 },
    { num: 0, periodOffset: 4 },
    { num: 5, periodOffset: 3 },
    { num: 4, periodOffset: 2 },
    { num: 8, periodOffset: 1 },
  ];

  return initialSeeds.map((item, idx): RoundResult => {
    const num = item.num;
    const color: RoundResult['color'] = num === 0 ? 'violet-red' : num === 5 ? 'violet-green' : [1, 3, 7, 9].includes(num) ? 'green' : 'red';
    const size: RoundResult['size'] = num >= 5 ? 'big' : 'small';
    return {
      roundId: `2026103100${1623 + idx}`,
      winningNumber: num,
      color,
      size,
      totalPool: 45000 + Math.floor(Math.random() * 80000),
      totalParticipants: 650 + Math.floor(Math.random() * 400),
      houseLiability: 12000 + Math.floor(Math.random() * 20000),
      timestamp: baseTime + idx * 60000,
    };
  }).reverse();
}

export function saveHistory(history: RoundResult[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history.slice(0, 100)));
  } catch {
    // fallback
  }
}

export type BetSlipStatus = 'PENDING' | 'WON' | 'LOST' | 'REFUNDED';
export type LegacyBetSlipStatus = 'pending' | 'won' | 'lost' | 'refunded';

export interface UserBetRecord extends Bet {
  periodId?: string;
  selection?: string;
  stake?: number;
  payout?: number;
  netProfit?: number;
  timestamp?: number;
  winningNumber?: number;
  won?: boolean;
  payoutAmount?: number;
  status: BetSlipStatus | LegacyBetSlipStatus;
}

export function loadUserBets(): UserBetRecord[] {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.USER_BETS);
    if (val) return JSON.parse(val);
  } catch {
    // fallback
  }
  return [];
}

export function saveUserBets(bets: UserBetRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_BETS, JSON.stringify(bets.slice(0, 100)));
  } catch {
    // fallback
  }
}

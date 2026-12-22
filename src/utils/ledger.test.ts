import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeBetStatus,
  mergeBetRecords,
  settlePendingBetsFromResults,
  computeRoundBetSummary,
  extractRoundIdFromTransaction,
  groupTransactionsByRound,
  validateDepositAmount,
  MIN_DEPOSIT_INR,
  MAX_DEPOSIT_INR,
} from './ledger';
import type { UserBetRecord, WalletTransaction } from './storage';
import type { RoundResult } from '../game/rules';

const baseBet = (overrides: Partial<UserBetRecord>): UserBetRecord => ({
  id: 'bet_1',
  roundId: '20261221001001',
  category: 'color',
  target: 'green',
  amount: 100,
  multiplier: 2,
  potentialPayout: 200,
  placedAt: 1000,
  status: 'PENDING',
  ...overrides,
});

describe('Bet slip normalization & settlement', () => {
  it('normalizes legacy lowercase and uppercase statuses', () => {
    assert.equal(normalizeBetStatus('pending'), 'PENDING');
    assert.equal(normalizeBetStatus('won'), 'WON');
    assert.equal(normalizeBetStatus('lost'), 'LOST');
    assert.equal(normalizeBetStatus('refunded'), 'REFUNDED');
    assert.equal(normalizeBetStatus('WON'), 'WON');
    assert.equal(normalizeBetStatus(undefined), 'PENDING');
  });

  it('merges remote bets without dropping local session pending bets', () => {
    const local = [
      baseBet({ id: 'local_only', status: 'PENDING', timestamp: 3000 }),
      baseBet({ id: 'synced', status: 'PENDING', timestamp: 2000 }),
    ];
    const remote = [
      baseBet({
        id: 'synced',
        status: 'won',
        payoutAmount: 196,
        won: true,
        timestamp: 2000,
      }),
      baseBet({
        id: 'remote_only',
        status: 'lost',
        payoutAmount: 0,
        won: false,
        timestamp: 1000,
      }),
    ];

    const merged = mergeBetRecords(local, remote);
    assert.equal(merged.length, 3);
    assert.equal(merged[0].id, 'local_only');
    assert.equal(merged[0].status, 'PENDING');
    assert.equal(merged[1].id, 'synced');
    assert.equal(merged[1].status, 'WON');
    assert.equal(merged[1].netProfit, 96);
    assert.equal(merged[2].id, 'remote_only');
    assert.equal(merged[2].status, 'LOST');
    assert.equal(merged[2].netProfit, -100);
  });

  it('settles all matching pending bets across multiple results with exact netProfit', () => {
    const bets: UserBetRecord[] = [
      baseBet({ id: 'b1', roundId: '20261221001001', category: 'color', target: 'green', amount: 100, multiplier: 2 }),
      baseBet({ id: 'b2', roundId: '20261221001002', category: 'size', target: 'big', amount: 50, multiplier: 2 }),
      baseBet({ id: 'b3', roundId: '20261221001099', category: 'number', target: 7, amount: 10, multiplier: 9 }),
    ];
    const results: RoundResult[] = [
      {
        roundId: '20261221001001',
        winningNumber: 1, // green, small
        color: 'green',
        size: 'small',
        totalPool: 1000,
        totalParticipants: 10,
        houseLiability: 100,
        timestamp: 5000,
      },
      {
        roundId: '20261221001002',
        winningNumber: 2, // red, small (loses big)
        color: 'red',
        size: 'small',
        totalPool: 1000,
        totalParticipants: 10,
        houseLiability: 100,
        timestamp: 6000,
      },
    ];

    const { updated, changed } = settlePendingBetsFromResults(bets, results);
    assert.equal(changed, true);

    assert.equal(updated[0].status, 'WON');
    assert.equal(updated[0].payout, 196);
    assert.equal(updated[0].netProfit, 96);

    assert.equal(updated[1].status, 'LOST');
    assert.equal(updated[1].payout, 0);
    assert.equal(updated[1].netProfit, -50);

    assert.equal(updated[2].status, 'PENDING');
  });
});

describe('Round result summary calculation', () => {
  it('returns NONE badge when user placed no bets', () => {
    const summary = computeRoundBetSummary([]);
    assert.equal(summary.hasBets, false);
    assert.equal(summary.badge, 'NONE');
  });

  it('computes net win, net loss, and break even badges accurately', () => {
    const winSummary = computeRoundBetSummary([
      baseBet({ id: '1', amount: 100, status: 'WON', payout: 196 }),
      baseBet({ id: '2', amount: 50, status: 'LOST', payout: 0 }),
    ]);
    assert.equal(winSummary.totalStaked, 150);
    assert.equal(winSummary.totalPayout, 196);
    assert.equal(winSummary.netProfit, 46);
    assert.equal(winSummary.badge, 'WON');

    const lossSummary = computeRoundBetSummary([
      baseBet({ id: '1', amount: 100, status: 'LOST', payout: 0 }),
    ]);
    assert.equal(lossSummary.netProfit, -100);
    assert.equal(lossSummary.badge, 'LOST');

    const evenSummary = computeRoundBetSummary([
      baseBet({ id: '1', amount: 100, status: 'WON', payout: 100 }),
    ]);
    assert.equal(evenSummary.netProfit, 0);
    assert.equal(evenSummary.badge, 'BREAK_EVEN');

    const refundSummary = computeRoundBetSummary([
      baseBet({ id: '1', amount: 100, status: 'REFUNDED', payout: 100 }),
    ]);
    assert.equal(refundSummary.netProfit, 0);
    assert.equal(refundSummary.badge, 'BREAK_EVEN');
  });
});

describe('Transaction round grouping', () => {
  it('extracts round ID from details and referenceId', () => {
    assert.equal(
      extractRoundIdFromTransaction({
        details: 'Stake placed on color [green] for Round #20261221001001',
      }),
      '20261221001001'
    );
    assert.equal(
      extractRoundIdFromTransaction({
        details: 'Win payout',
        referenceId: 'win_20261221001002_bet_123',
      }),
      '20261221001002'
    );
    assert.equal(
      extractRoundIdFromTransaction({
        details: 'Recharge via UPI',
      }),
      null
    );
  });

  it('groups round stakes and payouts with total P&L and separates deposits', () => {
    const txs: WalletTransaction[] = [
      {
        id: 'tx_win',
        type: 'bet_payout',
        amount: 196,
        balanceAfter: 196,
        details: 'Win payout for Round #20261221001001 on color [green]',
        timestamp: 5000,
      },
      {
        id: 'tx_stake_win',
        type: 'bet_deduct',
        amount: 100,
        balanceAfter: 0,
        details: 'Stake placed on color [green] for Round #20261221001001',
        timestamp: 4000,
      },
      {
        id: 'tx_stake_loss',
        type: 'bet_deduct',
        amount: 50,
        balanceAfter: 50,
        details: 'Stake placed on size [big] for Round #20261221001002',
        timestamp: 3000,
      },
      {
        id: 'tx_dep',
        type: 'deposit',
        amount: 500,
        balanceAfter: 600,
        details: 'Recharge via UPI',
        timestamp: 2000,
      },
    ];

    const grouped = groupTransactionsByRound(txs, {
      settledRoundIds: new Set(['20261221001001', '20261221001002']),
    });

    assert.equal(grouped.length, 3);
    const roundWin = grouped[0];
    assert.equal(roundWin.kind, 'round');
    if (roundWin.kind === 'round') {
      assert.equal(roundWin.roundId, '20261221001001');
      assert.equal(roundWin.totalStake, 100);
      assert.equal(roundWin.totalPayout, 196);
      assert.equal(roundWin.netPnL, 96);
      assert.equal(roundWin.roundStatus, 'WIN');
    }

    const roundLoss = grouped[1];
    assert.equal(roundLoss.kind, 'round');
    if (roundLoss.kind === 'round') {
      assert.equal(roundLoss.roundId, '20261221001002');
      assert.equal(roundLoss.totalStake, 50);
      assert.equal(roundLoss.totalPayout, 0);
      assert.equal(roundLoss.netPnL, -50);
      assert.equal(roundLoss.roundStatus, 'LOSS');
      assert.equal(roundLoss.items[0].pill, 'LOSS');
    }

    const deposit = grouped[2];
    assert.equal(deposit.kind, 'standalone');
    if (deposit.kind === 'standalone') {
      assert.equal(deposit.tx.pill, 'DEPOSIT');
    }
  });
});

describe('Deposit validation & Demo Mode guard', () => {
  it('enforces ₹100 min and ₹1,00,000 max when demo mode is off', () => {
    assert.equal(MIN_DEPOSIT_INR, 100);
    assert.equal(MAX_DEPOSIT_INR, 100000);

    assert.equal(validateDepositAmount('', false).valid, false);
    assert.equal(validateDepositAmount('0', false).valid, false);
    assert.equal(validateDepositAmount('50', false).valid, false);
    assert.equal(validateDepositAmount('5000000000', false).valid, false);
    assert.equal(validateDepositAmount('100001', false).valid, false);

    assert.equal(validateDepositAmount('100', false).valid, true);
    assert.equal(validateDepositAmount('500', false).valid, true);
    assert.equal(validateDepositAmount('100000', false).valid, true);
  });

  it('allows larger test amounts when Demo Deposit Mode is enabled', () => {
    assert.equal(validateDepositAmount('250000', true).valid, true);
    assert.equal(validateDepositAmount('50', true).valid, true);
    assert.equal(validateDepositAmount('0', true).valid, false);
    assert.equal(validateDepositAmount('5000000000', true).valid, false);
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkBetWin,
  calculateBetPayout,
  calculateLiabilityForOutcome,
  runRiskMinimizationEngine,
  getNumberColor,
  getNumberSize,
  calculateVipProgress,
  Bet
} from './rules';

test('getNumberColor maps correctly', () => {
  assert.equal(getNumberColor(0), 'violet-red');
  assert.equal(getNumberColor(5), 'violet-green');
  assert.equal(getNumberColor(1), 'green');
  assert.equal(getNumberColor(2), 'red');
  assert.equal(getNumberColor(3), 'green');
  assert.equal(getNumberColor(8), 'red');
});

test('getNumberSize maps correctly', () => {
  assert.equal(getNumberSize(0), 'small');
  assert.equal(getNumberSize(4), 'small');
  assert.equal(getNumberSize(5), 'big');
  assert.equal(getNumberSize(9), 'big');
});

test('checkBetWin handles numbers', () => {
  assert.equal(checkBetWin('number', 7, 7), true);
  assert.equal(checkBetWin('number', 7, 8), false);
});

test('checkBetWin handles colors according to rules', () => {
  // Green (1,3,7,9)
  assert.equal(checkBetWin('color', 'green', 1), true);
  assert.equal(checkBetWin('color', 'green', 3), true);
  assert.equal(checkBetWin('color', 'green', 7), true);
  assert.equal(checkBetWin('color', 'green', 9), true);
  assert.equal(checkBetWin('color', 'green', 2), false);

  // Red (2,4,6,8)
  assert.equal(checkBetWin('color', 'red', 2), true);
  assert.equal(checkBetWin('color', 'red', 4), true);
  assert.equal(checkBetWin('color', 'red', 6), true);
  assert.equal(checkBetWin('color', 'red', 8), true);
  assert.equal(checkBetWin('color', 'red', 7), false);

  // Violet (0, 5)
  assert.equal(checkBetWin('color', 'violet', 0), true);
  assert.equal(checkBetWin('color', 'violet', 5), true);
  assert.equal(checkBetWin('color', 'violet', 3), false);
});

test('checkBetWin handles size Big (5-9) and Small (0-4)', () => {
  assert.equal(checkBetWin('size', 'big', 5), true);
  assert.equal(checkBetWin('size', 'big', 9), true);
  assert.equal(checkBetWin('size', 'big', 4), false);

  assert.equal(checkBetWin('size', 'small', 0), true);
  assert.equal(checkBetWin('size', 'small', 4), true);
  assert.equal(checkBetWin('size', 'small', 5), false);
});

test('calculateBetPayout produces correct multipliers', () => {
  const betNumber: Bet = {
    id: 'b1',
    category: 'number',
    target: 8,
    amount: 100,
    multiplier: 9,
    potentialPayout: 900,
    placedAt: Date.now(),
    roundId: 'r1'
  };
  assert.equal(calculateBetPayout(betNumber, 8), 900);
  assert.equal(calculateBetPayout(betNumber, 7), 0);

  const betColorViolet: Bet = {
    id: 'b2',
    category: 'color',
    target: 'violet',
    amount: 100,
    multiplier: 4.5,
    potentialPayout: 450,
    placedAt: Date.now(),
    roundId: 'r1'
  };
  assert.equal(calculateBetPayout(betColorViolet, 0), 450);
  assert.equal(calculateBetPayout(betColorViolet, 5), 450);
  assert.equal(calculateBetPayout(betColorViolet, 2), 0);
});

test('runRiskMinimizationEngine picks outcome with minimum liability', () => {
  // Heavy bets on Red and Big and Number 8
  const bets: Bet[] = [
    {
      id: '1',
      category: 'color',
      target: 'red',
      amount: 10000,
      multiplier: 2,
      potentialPayout: 20000,
      placedAt: Date.now(),
      roundId: 'r1'
    },
    {
      id: '2',
      category: 'size',
      target: 'big',
      amount: 10000,
      multiplier: 2,
      potentialPayout: 20000,
      placedAt: Date.now(),
      roundId: 'r1'
    },
    {
      id: '3',
      category: 'number',
      target: 8,
      amount: 5000,
      multiplier: 9,
      potentialPayout: 45000,
      placedAt: Date.now(),
      roundId: 'r1'
    },
    // Very tiny bet on Green / Small (e.g. number 1 or 3)
    {
      id: '4',
      category: 'color',
      target: 'green',
      amount: 50,
      multiplier: 2,
      potentialPayout: 100,
      placedAt: Date.now(),
      roundId: 'r1'
    }
  ];

  const result = runRiskMinimizationEngine(bets);
  // Red numbers (2,4,6,8) or Big (5,6,7,8,9) have huge liabilities
  // Number 8 has liability = 20000 (red) + 20000 (big) + 45000 (num 8) = 85000
  // Number 1 is Green and Small:
  // Red loses, Big loses, Num 8 loses, Green wins (50 * 2 = 100 liability)
  // Violet 0 has 0 liability
  assert.ok(result.lowestLiability < 500);
  assert.ok([0, 1, 3].includes(result.winningNumber));
});

test('calculateVipProgress calculates tiers and percentages correctly', () => {
  // Starting at 0 volume: Level 1, 0% towards Level 2 (target 5000)
  const p0 = calculateVipProgress(0);
  assert.equal(p0.currentLevel, 1);
  assert.equal(p0.nextLevel, 2);
  assert.equal(p0.progressPercent, 0);
  assert.equal(p0.remainingToNext, 5000);

  // At 2500 volume: Level 1, 50% towards Level 2
  const p2500 = calculateVipProgress(2500);
  assert.equal(p2500.currentLevel, 1);
  assert.equal(p2500.nextLevel, 2);
  assert.equal(p2500.progressPercent, 50);
  assert.equal(p2500.remainingToNext, 2500);

  // At 5000 volume: Reaches Level 2, 0% towards Level 3 (target 20000)
  const p5000 = calculateVipProgress(5000);
  assert.equal(p5000.currentLevel, 2);
  assert.equal(p5000.nextLevel, 3);
  assert.equal(p5000.progressPercent, 0);
  assert.equal(p5000.remainingToNext, 15000);

  // At 12500 volume: Level 2, 50% towards Level 3 ((12500 - 5000) / 15000 = 50%)
  const p12500 = calculateVipProgress(12500);
  assert.equal(p12500.currentLevel, 2);
  assert.equal(p12500.progressPercent, 50);
});


export type BetCategory = 'color' | 'number' | 'size';

export type ColorTarget = 'green' | 'violet' | 'red';
export type SizeTarget = 'big' | 'small';
export type BetTarget = ColorTarget | SizeTarget | number;

export interface Bet {
  id: string;
  userId?: string;
  userName?: string;
  category: BetCategory;
  target: BetTarget;
  amount: number;
  multiplier: number;
  potentialPayout: number;
  placedAt: number;
  roundId: string;
}

export interface RoundResult {
  roundId: string;
  winningNumber: number;
  color: ColorTarget | 'violet-red' | 'violet-green';
  size: SizeTarget;
  totalPool: number;
  totalParticipants: number;
  houseLiability: number;
  timestamp: number;
}

// Multiplier configurations matching rules
export const MULTIPLIERS = {
  number: 9,
  colorGreen: 2,
  colorRed: 2,
  colorViolet: 4.5,
  sizeBig: 2,
  sizeSmall: 2,
} as const;

export function getMultiplier(category: BetCategory, target: BetTarget): number {
  if (category === 'number') return MULTIPLIERS.number;
  if (category === 'size') return MULTIPLIERS.sizeBig;
  if (category === 'color') {
    if (target === 'violet') return MULTIPLIERS.colorViolet;
    return MULTIPLIERS.colorGreen;
  }
  return 2;
}

export function getNumberColor(num: number): 'green' | 'red' | 'violet-red' | 'violet-green' {
  if (num === 0) return 'violet-red';
  if (num === 5) return 'violet-green';
  if ([1, 3, 7, 9].includes(num)) return 'green';
  return 'red';
}

export function getNumberSize(num: number): SizeTarget {
  return num >= 5 ? 'big' : 'small';
}

/**
 * Checks whether a bet wins against a given winning number outcome.
 */
export function checkBetWin(category: BetCategory, target: BetTarget, winningNumber: number): boolean {
  if (category === 'number') {
    return Number(target) === winningNumber;
  }
  if (category === 'size') {
    const size = getNumberSize(winningNumber);
    return target === size;
  }
  if (category === 'color') {
    if (target === 'violet') {
      return winningNumber === 0 || winningNumber === 5;
    }
    if (target === 'green') {
      return [1, 3, 7, 9].includes(winningNumber);
    }
    if (target === 'red') {
      return [2, 4, 6, 8].includes(winningNumber);
    }
  }
  return false;
}

/**
 * Calculates payout for a bet if winningNumber occurs.
 * Returns 0 if bet loses.
 */
export function calculateBetPayout(bet: Bet, winningNumber: number): number {
  const won = checkBetWin(bet.category, bet.target, winningNumber);
  if (!won) return 0;
  const mult = getMultiplier(bet.category, bet.target);
  return bet.amount * mult;
}

/**
 * Calculates total house liability (total payout amount the house must pay out)
 * across all active bets for a candidate winning number.
 */
export function calculateLiabilityForOutcome(bets: Bet[], candidateNumber: number): number {
  return bets.reduce((sum, bet) => sum + calculateBetPayout(bet, candidateNumber), 0);
}

/**
 * Risk Minimization Engine:
 * Evaluates all 10 possible outcomes (0 through 9) and selects the outcome
 * that yields the lowest payout liability for the house.
 */
export function runRiskMinimizationEngine(bets: Bet[]): {
  winningNumber: number;
  liabilityMap: Record<number, number>;
  lowestLiability: number;
  totalPool: number;
} {
  const liabilityMap: Record<number, number> = {};
  let totalPool = 0;

  for (const bet of bets) {
    totalPool += bet.amount;
  }

  for (let num = 0; num <= 9; num++) {
    liabilityMap[num] = calculateLiabilityForOutcome(bets, num);
  }

  // Find candidate numbers with minimal liability
  let minLiability = Infinity;
  for (let num = 0; num <= 9; num++) {
    if (liabilityMap[num] < minLiability) {
      minLiability = liabilityMap[num];
    }
  }

  // Filter outcomes that match minimum liability
  const optimalCandidates: number[] = [];
  for (let num = 0; num <= 9; num++) {
    if (liabilityMap[num] === minLiability) {
      optimalCandidates.push(num);
    }
  }

  // In case of multiple candidates tied with same minimum liability (e.g. 0 bets or balanced bets),
  // pick one randomly from optimal candidates.
  const selectedIndex = Math.floor(Math.random() * optimalCandidates.length);
  const winningNumber = optimalCandidates[selectedIndex];

  return {
    winningNumber,
    liabilityMap,
    lowestLiability: minLiability,
    totalPool,
  };
}

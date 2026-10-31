import { Bet, getMultiplier } from './rules';

const FIRST_NAMES = [
  'Aarav', 'Vihaan', 'Aditya', 'Sai', 'Reyansh', 'Arjun', 'Kabir', 'Rohan',
  'Priya', 'Ananya', 'Sneha', 'Diya', 'Ishaan', 'Tanvi', 'Rahul', 'Vikram',
  'Meera', 'Riya', 'Karan', 'Pooja', 'Deepak', 'Sanjay', 'Neha', 'Sunil'
];

export function generateSimulatedRoundBets(roundId: string): {
  bets: Bet[];
  participantCount: number;
  totalPointsPool: number;
} {
  // Participant count fluctuates between 400 and 1200 as specified
  const participantCount = Math.floor(400 + Math.random() * 800);
  const bets: Bet[] = [];

  // Contract tiers people typically bet on
  const amounts = [10, 20, 50, 100, 200, 500, 1000, 2000];

  // We sample bets representing the crowd. We can generate ~150-300 aggregated/individual representative bets
  // to avoid huge memory footprint while having a realistic distribution
  const simulatedBetCount = Math.floor(120 + Math.random() * 120);

  // Often the crowd piles onto a "hot" color or "big" or a popular number like 7 or 8!
  const popularColor = Math.random() > 0.5 ? 'red' : 'green';
  const popularSize = Math.random() > 0.45 ? 'big' : 'small';
  const popularNumber = Math.floor(Math.random() * 10);

  for (let i = 0; i < simulatedBetCount; i++) {
    const userRoll = Math.random();
    let category: Bet['category'] = 'color';
    let target: Bet['target'] = 'green';

    if (userRoll < 0.45) {
      // 45% bet on color
      category = 'color';
      const cRoll = Math.random();
      if (cRoll < 0.12) {
        target = 'violet'; // violet is rarer due to lower probability
      } else if (cRoll < 0.56) {
        target = popularColor;
      } else {
        target = popularColor === 'red' ? 'green' : 'red';
      }
    } else if (userRoll < 0.75) {
      // 30% bet on Big / Small
      category = 'size';
      target = Math.random() < 0.6 ? popularSize : (popularSize === 'big' ? 'small' : 'big');
    } else {
      // 25% bet on single numbers (high payout 9x)
      category = 'number';
      target = Math.random() < 0.3 ? popularNumber : Math.floor(Math.random() * 10);
    }

    const amount = amounts[Math.floor(Math.random() * amounts.length)] * (Math.random() > 0.85 ? 5 : 1);
    const multiplier = getMultiplier(category, target);
    const randomName = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)] + '***';

    bets.push({
      id: `sim-bet-${roundId}-${i}`,
      userName: randomName,
      category,
      target,
      amount,
      multiplier,
      potentialPayout: amount * multiplier,
      placedAt: Date.now() - Math.floor(Math.random() * 50000),
      roundId,
    });
  }

  // Calculate total pool
  const totalPointsPool = bets.reduce((acc, b) => acc + b.amount, 0) + Math.floor(participantCount * 35);

  return {
    bets,
    participantCount,
    totalPointsPool,
  };
}

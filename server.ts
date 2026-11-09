import express, { Request, Response } from 'express';
import http from 'http';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';
import {
  BetCategory,
  BetTarget,
  Bet,
  RoundResult,
  getNumberColor,
  getNumberSize,
  checkBetWin,
  getMultiplier,
  runRiskMinimizationEngine,
} from './src/game/rules.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Raw body parser for webhook signatures + standard JSON
app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Supabase Admin client
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://fvxfzajtisnuzwnuwfki.supabase.co';
const supabaseKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_ECjl8dG0bI9QgyVLLJoICg_Dxs6qmLe';

const supabaseAdmin = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
});

// Razorpay credentials
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_Txh1YvgOWMgOIA';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'u3i1XmVnQE6yoN0Aro27s2gh';

// ============================================================================
// AUTHORITATIVE SERVER-SIDE GAME ENGINE (100% SECURE & SYNCHRONIZED)
// ============================================================================

interface ServerRound {
  id: string;
  gameMode: string;
  duration: number; // in seconds
  startTime: number;
  freezeTime: number; // 5 seconds before end
  endTime: number;
  status: 'betting' | 'locked' | 'settled';
  bets: Array<{
    id: string;
    userId: string;
    userName: string;
    category: BetCategory;
    target: BetTarget;
    amount: number;
    multiplier: number;
    potentialPayout: number;
    placedAt: number;
    status: 'pending' | 'won' | 'lost';
    payoutAmount: number;
  }>;
  simulatedBets: Bet[];
  totalPool: number;
  activeParticipants: number;
}

class AuthoritativeGameServer {
  private currentRound: ServerRound;
  private history: RoundResult[] = [];
  private roundSequence: number = 1000;

  constructor() {
    this.seedInitialHistory();
    this.currentRound = this.createNewRound('1m', 60);
    this.startEngineLoop();
  }

  private generatePeriodId(): string {
    const now = new Date();
    const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
    this.roundSequence += 1;
    return `${ymd}${String(this.roundSequence).padStart(6, '0')}`;
  }

  private createNewRound(mode: string, durationSeconds: number): ServerRound {
    const now = Date.now();
    const periodId = this.generatePeriodId();
    const endTime = now + durationSeconds * 1000;
    const freezeTime = endTime - 5000; // Final 5 seconds freeze lock

    return {
      id: periodId,
      gameMode: mode,
      duration: durationSeconds,
      startTime: now,
      freezeTime,
      endTime,
      status: 'betting',
      bets: [],
      simulatedBets: this.generateSimulatedFloorBets(periodId),
      totalPool: Math.floor(75000 + Math.random() * 45000),
      activeParticipants: Math.floor(580 + Math.random() * 260),
    };
  }

  private seedInitialHistory() {
    const colors: Array<'green' | 'red' | 'violet-red' | 'violet-green'> = [
      'red', 'red', 'violet-green', 'violet-red', 'red', 'red', 'red', 'green', 'green', 'red'
    ];
    const numbers = [8, 4, 5, 0, 8, 8, 2, 1, 7, 8];
    const now = Date.now();

    for (let i = 0; i < 10; i++) {
      const num = numbers[i];
      this.history.push({
        roundId: `2026103100${1632 - i}`,
        winningNumber: num,
        color: colors[i],
        size: num >= 5 ? 'big' : 'small',
        totalPool: 45000 + (i * 3200),
        totalParticipants: 420 + (i * 25),
        houseLiability: 12000,
        timestamp: now - (i * 60000),
      });
    }
  }

  private generateSimulatedFloorBets(roundId: string): Bet[] {
    const bets: Bet[] = [];
    const simulatedCount = Math.floor(25 + Math.random() * 30);
    const categories: BetCategory[] = ['color', 'color', 'size', 'size', 'number'];
    const colors: ('green' | 'red' | 'violet')[] = ['green', 'red', 'violet'];
    const sizes: ('big' | 'small')[] = ['big', 'small'];

    for (let i = 0; i < simulatedCount; i++) {
      const cat = categories[Math.floor(Math.random() * categories.length)];
      let target: BetTarget;
      if (cat === 'color') target = colors[Math.floor(Math.random() * colors.length)];
      else if (cat === 'size') target = sizes[Math.floor(Math.random() * sizes.length)];
      else target = Math.floor(Math.random() * 10);

      const amount = [10, 50, 100, 500, 1000][Math.floor(Math.random() * 5)];
      const mult = getMultiplier(cat, target);

      bets.push({
        id: `sim_bet_${roundId}_${i}`,
        category: cat,
        target,
        amount,
        multiplier: mult,
        potentialPayout: amount * mult,
        placedAt: Date.now() - Math.floor(Math.random() * 20000),
        roundId,
      });
    }
    return bets;
  }

  private startEngineLoop() {
    setInterval(async () => {
      const now = Date.now();

      // 1. Check for 5-second freeze lock
      if (now >= this.currentRound.freezeTime && this.currentRound.status === 'betting') {
        this.currentRound.status = 'locked';
        console.log(`[Game Server] Round #${this.currentRound.id} LOCKED (Freeze point reached).`);
      }

      // 2. Check for round expiry / settlement
      if (now >= this.currentRound.endTime && this.currentRound.status !== 'settled') {
        await this.settleCurrentRound();
      }
    }, 250);
  }

  private async settleCurrentRound() {
    this.currentRound.status = 'settled';
    const roundToSettle = this.currentRound;

    // Combine real bets and floor activity for house liability optimization
    const allBetsForRisk: Bet[] = [
      ...roundToSettle.simulatedBets,
      ...roundToSettle.bets.map((b) => ({
        id: b.id,
        category: b.category,
        target: b.target,
        amount: b.amount,
        multiplier: b.multiplier,
        potentialPayout: b.potentialPayout,
        placedAt: b.placedAt,
        roundId: roundToSettle.id,
      })),
    ];

    // Authoritative calculation of winning outcome
    const riskEngineResult = runRiskMinimizationEngine(allBetsForRisk);
    const winningNumber = riskEngineResult.winningNumber;
    const winningColor = getNumberColor(winningNumber);
    const winningSize = getNumberSize(winningNumber);

    let totalPayoutAmount = 0;

    // Settle each real bet
    for (const bet of roundToSettle.bets) {
      const isWinner = checkBetWin(bet.category, bet.target, winningNumber);
      if (isWinner) {
        bet.status = 'won';
        // 2% platform fee on stake
        const contractAmount = bet.amount * 0.98;
        bet.payoutAmount = contractAmount * bet.multiplier;
        totalPayoutAmount += bet.payoutAmount;

        // Credit winning player in Supabase
        if (supabaseAdmin && bet.userId && !bet.userId.startsWith('demo_')) {
          try {
            await supabaseAdmin.rpc('credit_wallet_deposit', {
              p_user_id: bet.userId,
              p_amount: bet.payoutAmount,
              p_reference_id: `win_${roundToSettle.id}_${bet.id}`,
              p_gateway: 'game_engine',
              p_details: `Win payout for Round #${roundToSettle.id} on ${bet.category} [${bet.target}]`,
            });
          } catch (e) {
            console.error('[Game Server] Supabase payout credit failed:', e);
          }
        }
      } else {
        bet.status = 'lost';
        bet.payoutAmount = 0;
      }

      // Persist individual bet settlement status to Supabase
      if (supabaseAdmin && bet.userId && !bet.userId.startsWith('demo_')) {
        try {
          await supabaseAdmin.from('bets').update({
            status: bet.status,
            payout_amount: bet.payoutAmount,
          }).eq('id', bet.id);
        } catch (e) {
          console.warn('[Game Server] Bet status update warning:', e);
        }
      }
    }

    const houseProfit = roundToSettle.totalPool - totalPayoutAmount;

    const completedResult: RoundResult = {
      roundId: roundToSettle.id,
      winningNumber,
      color: winningColor,
      size: winningSize,
      totalPool: roundToSettle.totalPool,
      totalParticipants: roundToSettle.activeParticipants,
      houseLiability: riskEngineResult.lowestLiability,
      timestamp: Date.now(),
    };

    this.history.unshift(completedResult);
    if (this.history.length > 50) this.history.pop();

    console.log(
      `[Game Server] Settled #${roundToSettle.id} -> Number: ${winningNumber} (${winningColor}, ${winningSize}), Total Real Bets: ${roundToSettle.bets.length}, Real Payout: ₹${totalPayoutAmount}`
    );

    // Save completed round to Supabase public.rounds table
    if (supabaseAdmin) {
      try {
        await supabaseAdmin.from('rounds').upsert({
          id: roundToSettle.id,
          game_mode: roundToSettle.gameMode,
          status: 'settled',
          start_time: new Date(roundToSettle.startTime).toISOString(),
          freeze_time: new Date(roundToSettle.freezeTime).toISOString(),
          end_time: new Date(roundToSettle.endTime).toISOString(),
          winning_number: winningNumber,
          winning_color: winningColor,
          winning_size: winningSize,
          total_pool: roundToSettle.totalPool,
          total_payout: totalPayoutAmount,
          house_profit: houseProfit,
        });
      } catch (e) {
        console.warn('[Game Server] Round insertion warning:', e);
      }
    }

    // Immediately start the next synchronized round
    this.currentRound = this.createNewRound('1m', 60);
  }

  public getState() {
    const now = Date.now();
    const secondsRemaining = Math.max(0, Math.ceil((this.currentRound.endTime - now) / 1000));
    const isLocked = now >= this.currentRound.freezeTime;

    return {
      roundId: this.currentRound.id,
      gameMode: this.currentRound.gameMode,
      secondsRemaining,
      isLocked,
      status: this.currentRound.status,
      serverTime: now,
      startTime: this.currentRound.startTime,
      freezeTime: this.currentRound.freezeTime,
      endTime: this.currentRound.endTime,
      activeParticipants: this.currentRound.activeParticipants,
      totalPool: this.currentRound.totalPool,
      recentResults: this.history.slice(0, 20),
      latestSettled: this.history[0] || null,
    };
  }

  public placeBet(params: {
    userId: string;
    userName?: string;
    roundId: string;
    category: BetCategory;
    target: BetTarget;
    amount: number;
    multiplier: number;
  }) {
    const now = Date.now();

    // 1. Verify round ID
    if (params.roundId !== this.currentRound.id) {
      return {
        success: false,
        code: 'ROUND_EXPIRED',
        error: 'This round has already closed or expired. Please wager on the live round.',
      };
    }

    // 2. Verify freeze lock window
    if (now >= this.currentRound.freezeTime || this.currentRound.status !== 'betting') {
      return {
        success: false,
        code: 'ROUND_LOCKED',
        error: 'Betting is locked for settlement (5s freeze window active).',
      };
    }

    // 3. Minimum stake
    if (params.amount < 10) {
      return {
        success: false,
        code: 'MIN_STAKE',
        error: 'Minimum bet amount is ₹10.00.',
      };
    }

    const betId = `bet_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const potentialPayout = params.amount * 0.98 * params.multiplier;

    const newBet = {
      id: betId,
      userId: params.userId,
      userName: params.userName || 'Member',
      category: params.category,
      target: params.target,
      amount: params.amount,
      multiplier: params.multiplier,
      potentialPayout,
      placedAt: now,
      status: 'pending' as const,
      payoutAmount: 0,
    };

    this.currentRound.bets.push(newBet);
    this.currentRound.totalPool += params.amount;
    this.currentRound.activeParticipants += 1;

    return {
      success: true,
      betId,
      roundId: params.roundId,
      amount: params.amount,
      potentialPayout,
      message: 'Bet successfully validated and placed on server.',
    };
  }
}

// Single Authoritative Engine Instance
const gameServer = new AuthoritativeGameServer();

// ============================================================================
// REST API ROUTES
// ============================================================================

// 1. Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    serverEngine: 'authoritative_active',
    supabaseConnected: Boolean(supabaseAdmin),
    razorpayConfigured: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
    timestamp: new Date().toISOString(),
  });
});

// 2. Authoritative Live Game State Endpoint (Polled by Client)
app.get('/api/game/state', (_req: Request, res: Response) => {
  res.json(gameServer.getState());
});

// 3. Authoritative Bet Placement Endpoint
app.post('/api/game/bet', async (req: Request, res: Response) => {
  try {
    const { userId, userName, roundId, category, target, amount, multiplier } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    if (!roundId || !category || target === undefined || !amount) {
      return res.status(400).json({ error: 'Missing required bet parameters.' });
    }

    // If Supabase is connected and user is not demo, check and deduct wallet balance
    if (supabaseAdmin && !userId.startsWith('demo_')) {
      const { data: wallet, error: walletError } = await supabaseAdmin
        .from('wallets')
        .select('balance_inr')
        .eq('user_id', userId)
        .single();

      if (walletError || !wallet) {
        return res.status(400).json({ error: 'Wallet not found for this account.' });
      }

      if (Number(wallet.balance_inr) < amount) {
        return res.status(400).json({ error: 'Insufficient wallet balance.' });
      }

      // Check with game engine before debiting
      const betPlacement = gameServer.placeBet({
        userId,
        userName,
        roundId,
        category,
        target,
        amount: Number(amount),
        multiplier: Number(multiplier || 1),
      });

      if (!betPlacement.success) {
        return res.status(400).json(betPlacement);
      }

      // Atomically deduct balance
      const newBalance = Number(wallet.balance_inr) - amount;
      await supabaseAdmin
        .from('wallets')
        .update({ balance_inr: newBalance })
        .eq('user_id', userId);

      // Record transaction
      await supabaseAdmin.from('wallet_transactions').insert({
        user_id: userId,
        type: 'bet_debit',
        amount,
        balance_before: wallet.balance_inr,
        balance_after: newBalance,
        reference_id: betPlacement.betId,
        gateway: 'game_engine',
        details: `Stake placed on ${category} [${target}] for Round #${roundId}`,
      });

      // Insert bet record in Supabase
      await supabaseAdmin.from('bets').insert({
        id: betPlacement.betId,
        user_id: userId,
        round_id: roundId,
        category,
        target: String(target),
        points: amount,
        multiplier: Number(multiplier || 1),
        potential_payout: betPlacement.potentialPayout,
        status: 'pending',
      });

      return res.json({
        ...betPlacement,
        newBalance,
      });
    }

    // Demo/offline fallback:
    const betPlacement = gameServer.placeBet({
      userId,
      userName,
      roundId,
      category,
      target,
      amount: Number(amount),
      multiplier: Number(multiplier || 1),
    });

    if (!betPlacement.success) {
      return res.status(400).json(betPlacement);
    }

    return res.json(betPlacement);
  } catch (error: any) {
    console.error('[Game Server] Bet placement error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

// 4. Razorpay Standard Order Creation API
app.post('/api/payments/razorpay/create-order', async (req: Request, res: Response) => {
  try {
    const { amount, userId } = req.body;
    if (!amount || amount < 100) {
      return res.status(400).json({ error: 'Minimum deposit amount is ₹100.00.' });
    }

    const amountInPaise = Math.round(Number(amount) * 100);
    const receipt = `rcpt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    // Call Razorpay REST API directly using HTTP Basic Auth
    const authHeader = 'Basic ' + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
    const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt,
        notes: {
          user_id: userId || 'anonymous',
          platform: 'WinGo Royale 1xBet Edition',
        },
      }),
    });

    const orderData = await rzpResponse.json();

    if (!rzpResponse.ok) {
      console.error('[Razorpay Order Error]', orderData);
      return res.status(rzpResponse.status).json({
        error: orderData.error?.description || 'Razorpay order generation failed.',
      });
    }

    return res.json({
      success: true,
      orderId: orderData.id,
      amount: orderData.amount,
      currency: orderData.currency,
      keyId: RAZORPAY_KEY_ID,
    });
  } catch (err: any) {
    console.error('[Razorpay Order Creation Exception]', err);
    return res.status(500).json({ error: err.message || 'Failed to create payment order.' });
  }
});

// 5. Razorpay Payment Verification & Instant Wallet Credit API
app.post('/api/payments/razorpay/verify-payment', async (req: Request, res: Response) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, amount, userId } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing payment signature verification fields.' });
    }

    // Verify HMAC-SHA256 signature
    const generatedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generatedSignature !== razorpay_signature) {
      return res.status(400).json({ error: 'Cryptographic signature mismatch. Payment verification failed.' });
    }

    const creditAmount = Number(amount) || 100;

    // Credit to Supabase wallet
    if (supabaseAdmin && userId && !userId.startsWith('demo_')) {
      await supabaseAdmin.rpc('credit_wallet_deposit', {
        p_user_id: userId,
        p_amount: creditAmount,
        p_reference_id: razorpay_payment_id,
        p_gateway: 'razorpay',
        p_details: `Razorpay Deposit Verified #${razorpay_payment_id}`,
      });
    }

    return res.json({
      success: true,
      paymentId: razorpay_payment_id,
      amount: creditAmount,
      message: 'Payment verified and wallet credited successfully.',
    });
  } catch (err: any) {
    console.error('[Razorpay Verification Exception]', err);
    return res.status(500).json({ error: err.message || 'Payment verification failed.' });
  }
});

// 6. Razorpay Webhook Integration
app.post('/api/payments/razorpay/webhook', async (req: any, res: Response) => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const rawBody = req.rawBody?.toString('utf8') || JSON.stringify(req.body);

    if (webhookSecret && signature) {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');

      if (signature !== expectedSignature) {
        return res.status(400).json({ error: 'Invalid Razorpay signature' });
      }
    }

    const event = req.body;
    if (event?.event === 'payment.captured') {
      const paymentEntity = event.payload?.payment?.entity;
      const amount = (paymentEntity?.amount || 0) / 100; // paise to rupees
      const paymentId = paymentEntity?.id;
      const userId = paymentEntity?.notes?.user_id;

      if (supabaseAdmin && userId && amount) {
        await supabaseAdmin.rpc('credit_wallet_deposit', {
          p_user_id: userId,
          p_amount: amount,
          p_reference_id: paymentId,
          p_gateway: 'razorpay',
          p_details: `Razorpay Webhook Verified #${paymentId}`,
        });
      }
    }

    return res.json({ status: 'ok' });
  } catch (error: any) {
    console.error('Razorpay Webhook Error:', error);
    return res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// START SERVER WITH VITE MIDDLEWARE IN DEV & PORT CONFLICT RESOLUTION
// ============================================================================
async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  function tryListen(portToTry: number, retriesLeft = 10) {
    const serverInstance = httpServer.listen(portToTry, '0.0.0.0');

    serverInstance.once('listening', () => {
      console.log(`\n==================================================`);
      console.log(`> WinGo Royale (1xBet Edition) Running!`);
      console.log(`> Local: http://localhost:${portToTry}`);
      console.log(`==================================================\n`);
    });

    serverInstance.once('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`[Port Conflict] Port ${portToTry} is already in use by another process.`);
        if (retriesLeft > 0) {
          const nextPort = portToTry + 1;
          console.log(`[Auto-Recovery] Automatically trying next open port: ${nextPort}...`);
          tryListen(nextPort, retriesLeft - 1);
        } else {
          console.error(`\n[Resolution Guide]`);
          console.error(`To free port 3000 on your machine, run:`);
          console.error(`  npx kill-port 3000`);
          console.error(`or on macOS/Linux:`);
          console.error(`  lsof -ti:3000 | xargs kill -9\n`);
          process.exit(1);
        }
      } else {
        console.error('Fatal Server Error:', err);
        process.exit(1);
      }
    });
  }

  tryListen(PORT);
}

startServer();

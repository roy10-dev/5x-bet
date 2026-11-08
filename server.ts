import express, { Request, Response } from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Need raw body for payment gateway webhook cryptographic signature verification
app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Supabase Admin/Service-Role Client for privileged backend tasks (supports both new secret keys and legacy service_role keys)
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = (supabaseUrl && supabaseServiceRoleKey)
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false },
    })
  : null;

// ============================================================================
// 1. HEALTH CHECK ROUTE
// ============================================================================
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    supabaseConnected: Boolean(supabaseAdmin),
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// 2. CASHFREE PAYMENT GATEWAY INTEGRATION
// ============================================================================

/**
 * Create Order on Cashfree for UPI / Card checkout
 */
app.post('/api/payments/cashfree/create-order', async (req: Request, res: Response) => {
  try {
    const { amount, customerId, customerPhone, customerEmail } = req.body;

    if (!amount || amount < 100) {
      return res.status(400).json({ error: 'Minimum deposit amount is ₹100' });
    }

    const orderId = `ORDER_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const cashfreeAppId = process.env.CASHFREE_APP_ID;
    const cashfreeSecret = process.env.CASHFREE_SECRET_KEY;
    const cashfreeEnv = process.env.CASHFREE_ENV || 'TEST'; // TEST or PROD

    if (!cashfreeAppId || !cashfreeSecret) {
      // Return simulated success for dev preview if keys aren't configured yet
      return res.json({
        mock: true,
        orderId,
        paymentSessionId: `session_sim_${orderId}`,
        message: 'Cashfree credentials not set in .env. Running in simulated test mode.',
      });
    }

    const endpoint =
      cashfreeEnv === 'PROD'
        ? 'https://api.cashfree.com/pg/orders'
        : 'https://sandbox.cashfree.com/pg/orders';

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'x-client-id': cashfreeAppId,
        'x-client-secret': cashfreeSecret,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: amount,
        order_currency: 'INR',
        customer_details: {
          customer_id: customerId || 'guest_user',
          customer_phone: customerPhone || '9876543210',
          customer_email: customerEmail || 'user@example.com',
        },
        order_meta: {
          return_url: `${process.env.APP_URL || 'http://localhost:3000'}?order_id={order_id}`,
          notify_url: `${process.env.APP_URL || 'http://localhost:3000'}/api/payments/cashfree/webhook`,
        },
      }),
    });

    const data = await response.json();
    return res.json(data);
  } catch (error: any) {
    console.error('Cashfree order creation error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

/**
 * Cashfree Webhook Handler with Cryptographic HMAC-SHA256 Signature Verification
 */
app.post('/api/payments/cashfree/webhook', async (req: any, res: Response) => {
  try {
    const signature = req.headers['x-webhook-signature'] as string;
    const timestamp = req.headers['x-webhook-timestamp'] as string;
    const rawBody = req.rawBody?.toString('utf8') || JSON.stringify(req.body);
    const clientSecret = process.env.CASHFREE_SECRET_KEY;

    // Cryptographic signature verification in production
    if (clientSecret && signature && timestamp) {
      const signedPayload = timestamp + rawBody;
      const expectedSignature = crypto
        .createHmac('sha256', clientSecret)
        .update(signedPayload)
        .digest('base64');

      if (signature !== expectedSignature) {
        console.warn('Invalid Cashfree webhook signature detected.');
        return res.status(401).json({ error: 'Invalid webhook signature' });
      }
    }

    const event = req.body;
    console.log('Received Cashfree Webhook:', event?.type || event?.event);

    // When payment is successful:
    if (
      event?.type === 'PAYMENT_SUCCESS_WEBHOOK' ||
      event?.data?.payment?.payment_status === 'SUCCESS'
    ) {
      const order = event.data?.order || event.order;
      const payment = event.data?.payment || event.payment;
      const customer = event.data?.customer_details || {};
      const amount = payment?.payment_amount || order?.order_amount;
      const referenceId = payment?.cf_payment_id || order?.order_id;
      const userId = customer?.customer_id;

      if (supabaseAdmin && userId && amount) {
        // Execute atomic stored procedure
        const { data, error } = await supabaseAdmin.rpc('credit_wallet_deposit', {
          p_user_id: userId,
          p_amount: amount,
          p_reference_id: String(referenceId),
          p_gateway: 'cashfree',
          p_details: `UPI/Netbanking Ref #${referenceId}`,
        });

        if (error) {
          console.error('Supabase credit_wallet_deposit RPC error:', error);
          return res.status(500).json({ error: error.message });
        }
        console.log('Wallet credited via Cashfree webhook:', data);
      }
    }

    return res.status(200).json({ status: 'OK' });
  } catch (error: any) {
    console.error('Cashfree Webhook Handler Error:', error);
    return res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// 3. RAZORPAY WEBHOOK INTEGRATION (ALTERNATIVE PG)
// ============================================================================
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
    if (event.event === 'payment.captured') {
      const paymentEntity = event.payload.payment.entity;
      const amount = paymentEntity.amount / 100; // Razorpay amounts in paise
      const paymentId = paymentEntity.id;
      const userId = paymentEntity.notes?.user_id;

      if (supabaseAdmin && userId && amount) {
        await supabaseAdmin.rpc('credit_wallet_deposit', {
          p_user_id: userId,
          p_amount: amount,
          p_reference_id: paymentId,
          p_gateway: 'razorpay',
          p_details: `Razorpay UPI/Card Ref #${paymentId}`,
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
// 4. CASHFREE INSTANT PAYOUTS (WITHDRAWALS TO UPI / IMPS)
// ============================================================================
app.post('/api/payouts/instant-transfer', async (req: Request, res: Response) => {
  try {
    const { withdrawalId, amount, payoutMode, payoutTarget } = req.body;

    if (!amount || !payoutTarget) {
      return res.status(400).json({ error: 'Missing payout parameters' });
    }

    const cashfreePayoutClientId = process.env.CASHFREE_PAYOUT_CLIENT_ID;
    const cashfreePayoutSecret = process.env.CASHFREE_PAYOUT_SECRET;

    if (!cashfreePayoutClientId || !cashfreePayoutSecret) {
      // Simulated instant payout response
      return res.json({
        success: true,
        simulated: true,
        referenceId: `UTRN_${Date.now()}_UPI`,
        message: 'Payout simulation: ₹' + amount + ' transferred to ' + payoutTarget,
      });
    }

    // Cashfree Payouts API v2 (Direct UPI / IMPS transfer)
    const payoutUrl = 'https://payout-api.cashfree.com/payout/v1/directTransfer';
    const response = await fetch(payoutUrl, {
      method: 'POST',
      headers: {
        'x-client-id': cashfreePayoutClientId,
        'x-client-secret': cashfreePayoutSecret,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amount,
        transferId: `TR_${withdrawalId || Date.now()}`,
        transferMode: payoutMode === 'UPI' ? 'upi' : 'banktransfer',
        vpa: payoutMode === 'UPI' ? payoutTarget : undefined,
        remarks: 'WinGo Royale Wallet Withdrawal',
      }),
    });

    const data = await response.json();
    return res.json(data);
  } catch (error: any) {
    console.error('Payout API Error:', error);
    return res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// 5. START SERVER WITH VITE MIDDLEWARE IN DEV
// ============================================================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`> WinGo Royale Server running on http://localhost:${PORT}`);
  });
}

startServer();

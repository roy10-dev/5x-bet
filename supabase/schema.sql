-- ============================================================================
-- WINGO ROYALE: COMPLETE PRODUCTION SUPABASE DATABASE SCHEMA
-- Features: Real-time Betting, Row-Level Security (RLS), ACID Stored Procedures,
-- Race-condition prevention with row-locking (FOR UPDATE), and Webhook Idempotency.
-- ============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. User Profiles Table (Linked with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    uid VARCHAR(12) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE,
    full_name VARCHAR(100),
    avatar_url TEXT,
    vip_level INT NOT NULL DEFAULT 1 CHECK (vip_level BETWEEN 1 AND 10),
    total_bet_volume NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Wallets Table (Strict non-negative check & ledger consistency)
CREATE TABLE IF NOT EXISTS public.wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    balance_inr NUMERIC(14, 2) NOT NULL DEFAULT 5000.00 CHECK (balance_inr >= 0),
    locked_inr NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (locked_inr >= 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Game Rounds Table
CREATE TABLE IF NOT EXISTS public.rounds (
    id VARCHAR(32) PRIMARY KEY, -- E.g. '20261102001'
    game_mode VARCHAR(10) NOT NULL DEFAULT '1m', -- 30s, 1m, 3m, 5m
    status VARCHAR(20) NOT NULL DEFAULT 'betting' CHECK (status IN ('betting', 'locked', 'settled', 'cancelled')),
    start_time TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    freeze_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    winning_number INT CHECK (winning_number BETWEEN 0 AND 9),
    winning_color VARCHAR(10) CHECK (winning_color IN ('green', 'red', 'violet', 'green-violet', 'red-violet')),
    winning_size VARCHAR(10) CHECK (winning_size IN ('big', 'small')),
    total_pool NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    total_payout NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    house_profit NUMERIC(16, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Index for querying rounds quickly
CREATE INDEX IF NOT EXISTS idx_rounds_created_at ON public.rounds(created_at DESC);

-- 5. Bets Table
CREATE TABLE IF NOT EXISTS public.bets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    round_id VARCHAR(32) NOT NULL REFERENCES public.rounds(id) ON DELETE RESTRICT,
    category VARCHAR(20) NOT NULL CHECK (category IN ('color', 'number', 'size')),
    target VARCHAR(20) NOT NULL, -- 'green', '3', 'big', etc.
    points NUMERIC(12, 2) NOT NULL CHECK (points > 0),
    multiplier NUMERIC(6, 2) NOT NULL DEFAULT 1.0,
    potential_payout NUMERIC(14, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'won', 'lost', 'refunded')),
    payout_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_bets_user_id ON public.bets(user_id);
CREATE INDEX IF NOT EXISTS idx_bets_round_id ON public.bets(round_id);

-- 6. Wallet Transactions Ledger
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'bet_debit', 'bet_payout', 'bonus', 'refund')),
    amount NUMERIC(14, 2) NOT NULL,
    balance_before NUMERIC(14, 2) NOT NULL,
    balance_after NUMERIC(14, 2) NOT NULL,
    reference_id VARCHAR(100),
    gateway VARCHAR(30), -- 'cashfree', 'razorpay', 'internal'
    details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.wallet_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_ref ON public.wallet_transactions(reference_id);

-- 7. Withdrawals Requests Table
CREATE TABLE IF NOT EXISTS public.withdrawals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 110),
    payout_mode VARCHAR(10) NOT NULL CHECK (payout_mode IN ('UPI', 'IMPS')),
    payout_target VARCHAR(100) NOT NULL, -- UPI ID (VPA) or Account+IFSC
    gateway_transfer_id VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
    failure_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can view and edit their own profile
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

-- Wallets: Users can view own wallet, updates only via SECURITY DEFINER functions
CREATE POLICY "Users can view own wallet"
    ON public.wallets FOR SELECT
    USING (auth.uid() = user_id);

-- Rounds: Everyone (including public) can read rounds & history
CREATE POLICY "Public read access to rounds"
    ON public.rounds FOR SELECT
    USING (true);

-- Bets: Users can read their own bets
CREATE POLICY "Users can view own bets"
    ON public.bets FOR SELECT
    USING (auth.uid() = user_id);

-- Transactions: Users can view their own ledger
CREATE POLICY "Users can view own transactions"
    ON public.wallet_transactions FOR SELECT
    USING (auth.uid() = user_id);

-- Withdrawals: Users can view their own withdrawal requests
CREATE POLICY "Users can view own withdrawals"
    ON public.withdrawals FOR SELECT
    USING (auth.uid() = user_id);

-- ============================================================================
-- ATOMIC STORED PROCEDURES (PL/pgSQL with FOR UPDATE Row-Level Locking)
-- ============================================================================

-- Function 1: Automatically setup Profile & Wallet on Supabase Auth SignUp
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_uid VARCHAR(12);
BEGIN
    -- Generate numeric UID e.g. 4728097
    new_uid := floor(1000000 + random() * 9000000)::text;

    INSERT INTO public.profiles (id, uid, phone, full_name, avatar_url, vip_level, total_bet_volume)
    VALUES (
        NEW.id,
        new_uid,
        NEW.phone,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'PLAYER_' || substring(NEW.id::text, 1, 6)),
        NEW.raw_user_meta_data->>'avatar_url',
        1,
        0.00
    );

    -- Provision initial wallet (₹5,000 promo demo balance for user satisfaction)
    INSERT INTO public.wallets (user_id, balance_inr, locked_inr, currency)
    VALUES (NEW.id, 5000.00, 0.00, 'INR');

    -- Insert ledger record
    INSERT INTO public.wallet_transactions (user_id, type, amount, balance_before, balance_after, reference_id, details)
    VALUES (NEW.id, 'bonus', 5000.00, 0.00, 5000.00, 'WELCOME_PROMO_' || new_uid, 'Welcome Signup Credit');

    RETURN NEW;
END;
$$;

-- Trigger for auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- Function 2: Atomically Place Bet with Wallet Balance Lock (Prevents Race Conditions)
CREATE OR REPLACE FUNCTION public.place_user_bet(
    p_user_id UUID,
    p_round_id VARCHAR(32),
    p_category VARCHAR(20),
    p_target VARCHAR(20),
    p_points NUMERIC(12, 2),
    p_multiplier NUMERIC(6, 2)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_round_status VARCHAR(20);
    v_wallet_balance NUMERIC(14, 2);
    v_new_balance NUMERIC(14, 2);
    v_potential_payout NUMERIC(14, 2);
    v_bet_id UUID;
    v_new_volume NUMERIC(14, 2);
    v_new_vip INT;
BEGIN
    -- 1. Check if Round exists and is currently in 'betting' status (not frozen)
    SELECT status INTO v_round_status FROM public.rounds WHERE id = p_round_id;
    IF v_round_status IS NULL THEN
        RAISE EXCEPTION 'Round % does not exist', p_round_id;
    END IF;
    IF v_round_status != 'betting' THEN
        RAISE EXCEPTION 'Betting is closed for round % (Status: %)', p_round_id, v_round_status;
    END IF;

    -- 2. Lock the user wallet row FOR UPDATE to prevent concurrent overdraws
    SELECT balance_inr INTO v_wallet_balance
    FROM public.wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF v_wallet_balance IS NULL THEN
        RAISE EXCEPTION 'Wallet not found for user %', p_user_id;
    END IF;

    IF v_wallet_balance < p_points THEN
        RAISE EXCEPTION 'Insufficient balance: Current ₹%, Required ₹%', v_wallet_balance, p_points;
    END IF;

    -- 3. Deduct points from wallet
    v_new_balance := v_wallet_balance - p_points;
    UPDATE public.wallets
    SET balance_inr = v_new_balance, updated_at = now()
    WHERE user_id = p_user_id;

    -- 4. Calculate potential payout
    IF p_category = 'number' THEN
        v_potential_payout := p_points * 9.0;
    ELSIF p_category = 'color' AND p_target = 'violet' THEN
        v_potential_payout := p_points * 4.5;
    ELSE
        v_potential_payout := p_points * 2.0;
    END IF;

    -- 5. Insert bet record
    INSERT INTO public.bets (
        user_id, round_id, category, target, points, multiplier, potential_payout, status
    ) VALUES (
        p_user_id, p_round_id, p_category, p_target, p_points, p_multiplier, v_potential_payout, 'pending'
    ) RETURNING id INTO v_bet_id;

    -- 6. Insert audit ledger transaction
    INSERT INTO public.wallet_transactions (
        user_id, type, amount, balance_before, balance_after, reference_id, details
    ) VALUES (
        p_user_id, 'bet_debit', p_points, v_wallet_balance, v_new_balance, v_bet_id::text,
        'Placed Bet on ' || UPPER(p_category) || ' (' || UPPER(p_target) || ')'
    );

    -- 7. Update round total pool
    UPDATE public.rounds
    SET total_pool = total_pool + p_points
    WHERE id = p_round_id;

    -- 8. Increment user's total betting volume & recalculate VIP tier
    UPDATE public.profiles
    SET total_bet_volume = total_bet_volume + p_points,
        vip_level = CASE
            WHEN (total_bet_volume + p_points) >= 500000 THEN 7
            WHEN (total_bet_volume + p_points) >= 200000 THEN 6
            WHEN (total_bet_volume + p_points) >= 100000 THEN 5
            WHEN (total_bet_volume + p_points) >= 50000 THEN 4
            WHEN (total_bet_volume + p_points) >= 25000 THEN 3
            WHEN (total_bet_volume + p_points) >= 10000 THEN 2
            ELSE 1
        END,
        updated_at = now()
    WHERE id = p_user_id
    RETURNING total_bet_volume, vip_level INTO v_new_volume, v_new_vip;

    RETURN jsonb_build_object(
        'success', true,
        'bet_id', v_bet_id,
        'new_balance', v_new_balance,
        'vip_level', v_new_vip,
        'total_volume', v_new_volume
    );
END;
$$;


-- Function 3: Idempotent Payment Webhook Wallet Credit (Cashfree / Razorpay)
CREATE OR REPLACE FUNCTION public.credit_wallet_deposit(
    p_user_id UUID,
    p_amount NUMERIC(14, 2),
    p_reference_id VARCHAR(100),
    p_gateway VARCHAR(30),
    p_details TEXT DEFAULT 'Deposit Credited via PG Webhook'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_already_processed INT;
    v_wallet_balance NUMERIC(14, 2);
    v_new_balance NUMERIC(14, 2);
BEGIN
    -- Idempotency check: Don't credit duplicate webhook event calls
    SELECT COUNT(*) INTO v_already_processed
    FROM public.wallet_transactions
    WHERE reference_id = p_reference_id AND type = 'deposit';

    IF v_already_processed > 0 THEN
        RETURN jsonb_build_object(
            'success', true,
            'status', 'already_processed',
            'message', 'Transaction already credited previously'
        );
    END IF;

    -- Lock wallet
    SELECT balance_inr INTO v_wallet_balance
    FROM public.wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF v_wallet_balance IS NULL THEN
        RAISE EXCEPTION 'Wallet does not exist for user %', p_user_id;
    END IF;

    v_new_balance := v_wallet_balance + p_amount;

    UPDATE public.wallets
    SET balance_inr = v_new_balance, updated_at = now()
    WHERE user_id = p_user_id;

    -- Write audit log
    INSERT INTO public.wallet_transactions (
        user_id, type, amount, balance_before, balance_after, reference_id, gateway, details
    ) VALUES (
        p_user_id, 'deposit', p_amount, v_wallet_balance, v_new_balance, p_reference_id, p_gateway, p_details
    );

    RETURN jsonb_build_object(
        'success', true,
        'status', 'credited',
        'amount', p_amount,
        'new_balance', v_new_balance
    );
END;
$$;


-- Function 4: Atomic Withdrawal Request (Locks Funds in locked_inr)
CREATE OR REPLACE FUNCTION public.request_user_withdrawal(
    p_user_id UUID,
    p_amount NUMERIC(14, 2),
    p_payout_mode VARCHAR(10),
    p_payout_target VARCHAR(100)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_wallet_balance NUMERIC(14, 2);
    v_withdrawal_id UUID;
BEGIN
    SELECT balance_inr INTO v_wallet_balance
    FROM public.wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF v_wallet_balance < p_amount THEN
        RAISE EXCEPTION 'Insufficient balance: available ₹%, requested ₹%', v_wallet_balance, p_amount;
    END IF;

    -- Deduct from available balance, hold in locked_inr
    UPDATE public.wallets
    SET balance_inr = balance_inr - p_amount,
        locked_inr = locked_inr + p_amount,
        updated_at = now()
    WHERE user_id = p_user_id;

    INSERT INTO public.withdrawals (
        user_id, amount, payout_mode, payout_target, status
    ) VALUES (
        p_user_id, p_amount, p_payout_mode, p_payout_target, 'pending'
    ) RETURNING id INTO v_withdrawal_id;

    INSERT INTO public.wallet_transactions (
        user_id, type, amount, balance_before, balance_after, reference_id, details
    ) VALUES (
        p_user_id, 'withdrawal', p_amount, v_wallet_balance, v_wallet_balance - p_amount, v_withdrawal_id::text,
        'Withdrawal Requested via ' || p_payout_mode || ' to ' || p_payout_target
    );

    RETURN jsonb_build_object(
        'success', true,
        'withdrawal_id', v_withdrawal_id,
        'new_balance', v_wallet_balance - p_amount
    );
END;
$$;

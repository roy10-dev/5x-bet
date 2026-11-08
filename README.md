# 🎰 WinGo Royale — Real-Time Color & Number Prediction Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61dafb.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v4.0-38bdf8.svg)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.21-black.svg)](https://expressjs.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e.svg)](https://supabase.com/)
[![Test Suite](https://img.shields.io/badge/Tests-8%20Passing-success.svg)](#-test-suite--verification)

WinGo Royale is an enterprise-grade, high-concurrency color and number prediction platform inspired by the popular WinGo 1-Minute lottery game. Engineered with a bespoke **whitish-beige luxury casino aesthetic**, the platform features a real-time 60-second round cycle, a 55-second freeze lock, an intelligent operator risk-minimization engine, a procedural Web Audio synthesizer, full-stack Express backend APIs, Supabase ACID PostgreSQL stored procedures, and integrations for India's leading payment gateways (Cashfree & Razorpay).

---

## 📑 Table of Contents

1. [🌟 Complete Feature Breakdown](#-complete-feature-breakdown)
   - [Real-Time Game Loop & Freeze Window](#1-real-time-game-loop--freeze-window)
   - [Whitish-Beige Luxury Casino UI](#2-whitish-beige-luxury-casino-ui)
   - [Interactive Bet Slip Drawer](#3-interactive-bet-slip-drawer)
   - [Interactive 'How To Play' Tutorial Carousel](#4-interactive-how-to-play-tutorial-carousel)
   - [VIP Loyalty & Volume Progression Bar](#5-vip-loyalty--volume-progression-bar)
   - [Fintech Wallet: Deposit & Withdrawal](#6-fintech-wallet-deposit--withdrawal)
   - [Game History, SVG Trend Chart & My Bets](#7-game-history-svg-trend-chart--my-bets)
   - [Procedural Web Audio & Haptics Engine](#8-procedural-web-audio--haptics-engine)
2. [🛠️ Developer Tools & Scripts](#️-developer-tools--scripts)
   - [CLI Commands & NPM Scripts](#cli-commands--npm-scripts)
   - [In-App Developer Tools & Debuggers](#in-app-developer-tools--debuggers)
   - [REST API Testing with cURL](#rest-api-testing-with-curl)
   - [Browser Automation & Verification](#browser-automation--verification)
3. [📐 Game Engine & Mathematical Rules](#-game-engine--mathematical-rules)
   - [Commission Structure](#commission-structure)
   - [Payout Multipliers Table](#payout-multipliers-table)
   - [Operator Risk Minimization Algorithm](#operator-risk-minimization-algorithm)
4. [🏗️ Architecture & Technology Stack](#️-architecture--technology-stack)
5. [🌐 Backend API & Webhooks](#-backend-api--webhooks)
   - [Express Endpoints](#express-endpoints)
   - [Webhook Signature Verification](#webhook-signature-verification)
6. [🗄️ Database Schema & ACID Stored Procedures](#️-database-schema--acid-stored-procedures)
   - [Database Entities](#database-entities)
   - [Atomic PL/pgSQL Procedures](#atomic-plpgsql-procedures)
7. [🔐 Authentication System](#-authentication-system)
8. [🚀 Getting Started & Environment Setup](#-getting-started--environment-setup)
9. [🧪 Test Suite & Verification](#-test-suite--verification)

---

## 🌟 Complete Feature Breakdown

### 1. Real-Time Game Loop & Freeze Window
- **1-Minute Round Cadence**: Continuous 60-second synchronized timer with real-time period ID generator (`YYYYMMDD` + 4-digit round sequence, e.g. `202611020421`).
- **Circular SVG Countdown**: High-precision SVG radial ring depicting the remaining seconds in real time.
- **55-Second Freeze Lock (Final 5s)**: At $t \le 5\text{s}$, the entire betting board locks with a frosted glass countdown overlay (`5, 4, 3, 2, 1`), warning siren, and disabled betting controls to eliminate front-running and arbitrage.
- **Round Result Modal**: Dramatic celebratory popup detailing the winning number, color badges, Big/Small size, and individual user payouts with particle confetti.

### 2. Whitish-Beige Luxury Casino UI
- **Refined Color Palette**: Hand-crafted whitish-beige theme using ivory, bone, and warm stone surfaces (`#F7F6F2`, `#FAF9F6`, `#EFECE6`, `#D8D2C2`) accented with regal burgundy and gold tones.
- **Dual-Color Split Badges**: Numbers `0` (Red + Violet) and `5` (Green + Violet) feature distinct linear gradient split-chip designs.
- **Top Navigation Bar**: Live balance display, rapid deposit/withdrawal shortcuts, procedural sound toggle, and live winning announcement ticker.
- **Bottom Navigation**: Sticky 4-tab bar (Home, Activity, Promotion, Account) with active state indicators.

### 3. Interactive Bet Slip Drawer
- **Quick Selection Tabs**: Green, Violet, Red, Big, Small, and Numbers 0–9.
- **Bet Multipliers**: $\times 1$, $\times 5$, $\times 10$, $\times 20$, $\times 50$, $\times 100$.
- **Preset Currency Chips**: ₹10, ₹100, ₹1,000, ₹10,000 with stepper controls ($\pm 1$) for custom increments.
- **Live Net Calculation**: Shows gross bet, 2% platform commission deduction, actual contract value, and potential win payout before placing.
- **Balance Safeguards**: Automatic validation against user wallet balance with instant deposit modal prompt if funds are insufficient.

### 4. Interactive 'How To Play' Tutorial Carousel
- Accessible from the header or info buttons.
- Multi-step visual tutorial modal covering:
  - **Step 1: Betting Board & Selections** — Overview of Color bets, Number bets, and Big/Small options.
  - **Step 2: Multipliers & Payouts** — Mathematical explanation of the $9\times$, $2\times$, $4.5\times$, and $1.5\times$ multipliers.
  - **Step 3: Round Timing & 55s Freeze** — The 60-second cycle, the critical 5-second freeze lock, and trade settlement.
  - **Step 4: Special Split Colors (0 & 5)** — Explains the unique rules for `0` (Red + Violet) and `5` (Green + Violet).

### 5. VIP Loyalty & Volume Progression Bar
- **10 VIP Tiers**: Progressive loyalty rewards scaling from VIP 1 to VIP 10.
- **Visual Progress Bar**: Real-time progress bar in the **Account** tab calculating current turnover volume vs. the next tier threshold.
- **Tier Perks**: Automatic calculation of required volume, rebate multipliers, priority payout status, and dedicated VIP badges.

### 6. Fintech Wallet: Deposit & Withdrawal
- **Deposit Modal**:
  - Dynamic **UPI QR Code generator** with `upi://pay` deep-links for Google Pay, PhonePe, and Paytm.
  - Quick deposit packages: ₹100, ₹500, ₹1,000, ₹5,000, ₹10,000 with tiered promotional bonuses (+2% to +10%).
  - Direct integration ready for **Cashfree Payment Gateway** and **Razorpay**.
- **Withdraw Modal**:
  - Real-time balance verification and live calculation of 3% TDS / platform handling fee.
  - Payout destinations: Bank Transfer (Account Number + IFSC) and UPI VPA (`username@bank`).
  - Validation ensures withdrawal amounts respect minimum requirements and available balances.

### 7. Game History, SVG Trend Chart & My Bets
- **Game History Table**: Lists past round periods, winning numbers, split color badges, and Big/Small results.
- **SVG Trend Polyline Chart**: Visual trend graph plotting the sequential trajectory of outcomes (0–9) across recent rounds.
- **My Bets Ledger**: Personal round-by-round transaction log displaying bet target, contract amount, won/lost status, and credit payouts.

### 8. Procedural Web Audio & Haptics Engine
- Synthesizes audio natively using browser **Web Audio API** (zero MP3/WAV assets required):
  - **Countdown Tick**: High-frequency sine pip during the countdown.
  - **Freeze Warning Alarm**: Dual-tone sawtooth siren at $t \le 5\text{s}$.
  - **Chip Click**: Tactile acoustic impulse when clicking betting chips.
  - **Win Fanfare**: Ascending arpeggio chord (C5, E5, G5, C6) with exponential envelope decay.
  - **Loss Chime**: Soft low-pass chime for rounds without a payout.
  - **Mute Toggle**: Global audio mute state managed in the navigation bar.

---

## 🛠️ Developer Tools & Scripts

### CLI Commands & NPM Scripts

| Command | Action | Description |
| :--- | :--- | :--- |
| `npm run dev` | **Start Dev Server** | Launches Express API backend and Vite middleware on port 3000 via `tsx server.ts`. |
| `npm test` | **Run Unit Tests** | Executes `tsx --test src/game/rules.test.ts` via the native Node.js test runner. |
| `npm run build` | **Production Build** | Compiles TypeScript and creates optimized Vite production bundle in `/dist`. |
| `npm start` | **Production Server** | Starts Express production server hosting the static client bundle and live API. |
| `npm run lint` | **Typecheck Codebase** | Runs TypeScript compiler in no-emit mode (`tsc --noEmit`) to verify types. |
| `npm run clean` | **Clean Build Artifacts**| Deletes `/dist` and transient output files. |

### In-App Developer Tools & Debuggers

1. **Balance Reset Tool**:
   - Location: Header balance bar and Account tab.
   - Action: Click the reload icon to instantly reset demo funds to ₹5,000 without refreshing or losing state.
2. **Instant Demo Login Preset**:
   - Location: Member Sign-In Modal (`AuthModal.tsx`).
   - Action: Click **"Use Quick Demo Login"** to bypass external OTP/OAuth providers for rapid local frontend testing.
3. **Simulated High-Concurrency Bot Engine (`mockData.ts`)**:
   - Periodically injects synthetic concurrent bets across colors, sizes, and numbers to simulate an active gaming floor.
4. **Dev Server API Health Inspection**:
   - Inspect live server status, environment, and Supabase connectivity via terminal:
     ```bash
     curl -s http://localhost:3000/api/health
     ```

### REST API Testing with cURL

```bash
# 1. Health & Database Connectivity Check
curl -X GET http://localhost:3000/api/health

# 2. Test Cashfree Order Creation
curl -X POST http://localhost:3000/api/payments/cashfree/create-order \
  -H "Content-Type: application/json" \
  -d '{"amount": 500, "customerPhone": "9876543210", "customerName": "Test Player"}'

# 3. Simulate Cashfree Webhook Success Notification
curl -X POST http://localhost:3000/api/payments/cashfree/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "order": {
        "order_id": "test_order_123",
        "order_amount": 1000,
        "customer_details": { "customer_id": "demo-user-id" }
      },
      "payment": { "payment_status": "SUCCESS" }
    }
  }'

# 4. Test Automated Withdrawal Transfer Payout
curl -X POST http://localhost:3000/api/payouts/instant-transfer \
  -H "Content-Type: application/json" \
  -d '{"withdrawalId": "w_123", "amount": 500, "transferMode": "UPI", "vpa": "player@okhdfcbank"}'
```

### Browser Automation & Verification
The repository is fully compatible with Playwright CLI for headless visual inspection and E2E validation:
```bash
playwright-cli open http://localhost:3000
playwright-cli screenshot
playwright-cli close
```

---

## 📐 Game Engine & Mathematical Rules

### Commission Structure
A flat 2% platform service charge is deducted from all placed bets:
$$\text{Contract Amount} = \text{Bet Amount} \times 0.98$$

### Payout Multipliers Table

| Category | Selection | Winning Numbers | Multiplier on Contract Amount | Example (₹100 Bet $\rightarrow$ ₹98 Contract) |
| :--- | :--- | :--- | :--- | :--- |
| **Color** | **Green** | `1, 3, 7, 9` | **$2.0\times$** | ₹98 $\times 2.0 =$ ₹196 |
| **Color** | **Green (Split)** | `5` | **$1.5\times$** (Half Win) | ₹98 $\times 1.5 =$ ₹147 |
| **Color** | **Red** | `2, 4, 6, 8` | **$2.0\times$** | ₹98 $\times 2.0 =$ ₹196 |
| **Color** | **Red (Split)** | `0` | **$1.5\times$** (Half Win) | ₹98 $\times 1.5 =$ ₹147 |
| **Color** | **Violet** | `0, 5` | **$4.5\times$** | ₹98 $\times 4.5 =$ ₹441 |
| **Number**| **Any Digit (0–9)** | Exact Match | **$9.0\times$** | ₹98 $\times 9.0 =$ ₹882 |
| **Size**  | **Big** | `5, 6, 7, 8, 9` | **$2.0\times$** | ₹98 $\times 2.0 =$ ₹196 |
| **Size**  | **Small** | `0, 1, 2, 3, 4` | **$2.0\times$** | ₹98 $\times 2.0 =$ ₹196 |

### Operator Risk Minimization Algorithm
In every round, the engine computes potential operator payout liabilities across all possible outcomes $n \in \{0, 1, \dots, 9\}$:
$$L(n) = \sum_{b \in B} \text{calculateBetPayout}(b, n)$$
The winning number $N^*$ is determined by:
$$N^* = \arg\min_{n \in \{0,\dots,9\}} L(n)$$
*If liabilities are identical or zero, the engine falls back to cryptographically uniform pseudo-random number generation.*

---

## 🏗️ Architecture & Technology Stack

```
├── server.ts                   # Full-Stack Express Server (Port 3000 + Vite Middleware)
├── index.html                  # HTML5 Entry Point with SEO & OpenGraph meta tags
├── src/
│   ├── main.tsx                # React DOM root mounting
│   ├── App.tsx                 # Core game state coordinator, round loop, tabs
│   ├── index.css               # Tailwind CSS v4 styling rules
│   ├── components/
│   │   ├── AuthModal.tsx       # Phone OTP, Google OAuth & Demo login modal
│   │   ├── BetSlipModal.tsx    # Bottom betting drawer with chips & multipliers
│   │   ├── DepositModal.tsx    # UPI QR generator & payment gateway interface
│   │   ├── Header.tsx          # Navigation, balance reset, sound toggle, VIP
│   │   ├── HistoryAndStats.tsx # Game history, SVG trendline, My Bets table
│   │   ├── HowToPlayModal.tsx  # 4-step interactive tutorial carousel
│   │   ├── RoundResultModal.tsx# Result announcement & payout celebration modal
│   │   └── WithdrawModal.tsx   # Bank & UPI withdrawal drawer with TDS breakdown
│   ├── game/
│   │   ├── rules.ts            # Decoupled pure game engine, VIP, and risk logic
│   │   └── rules.test.ts       # 8 unit test suites running via node:test
│   ├── lib/
│   │   └── supabase.ts         # Supabase client, auth helpers, demo fallbacks
│   └── utils/
│       ├── audio.ts            # Web Audio API procedural synthesizer
│       └── mockData.ts         # Initial historical seeds & bot simulation traffic
├── supabase/
│   └── schema.sql              # ACID PostgreSQL tables, RLS policies, stored procedures
└── package.json                # Project dependencies and CLI scripts
```

---

## 🌐 Backend API & Webhooks

The full-stack Express server (`server.ts`) handles API routes while serving the Vite SPA:

### Express Endpoints

1. **`GET /api/health`**
   - Returns server health, active environment, and Supabase connection flag.
2. **`POST /api/payments/cashfree/create-order`**
   - Creates a transaction order with Cashfree Payment Gateway.
   - Generates dynamic `payment_session_id` for client checkout.
3. **`POST /api/payments/cashfree/webhook`**
   - Listens for asynchronous payment status events (`SUCCESS`, `FAILED`).
   - Verifies the signature using `CASHFREE_SECRET_KEY` via HMAC-SHA256 (`x-webhook-signature`).
   - Calls the `credit_wallet_deposit` database procedure to atomically credit the user's wallet.
4. **`POST /api/payments/razorpay/webhook`**
   - Alternative webhook handler for Razorpay deposits.
   - Validates `x-razorpay-signature` against `RAZORPAY_WEBHOOK_SECRET`.
5. **`POST /api/payouts/instant-transfer`**
   - Dispatches automated payouts to user bank accounts or UPI VPAs using Cashfree Instant Payouts.

---

## 🗄️ Database Schema & ACID Stored Procedures

Located in `supabase/schema.sql`, the PostgreSQL schema ensures complete financial integrity and transaction atomicity:

### Database Entities
- `profiles`: User identity, phone number, display name, avatar, and VIP tier (1–10).
- `wallets`: Wallet balance in INR, locked balance (for pending withdrawals), and cumulative turnover volume.
- `rounds`: Period ID, round state (`active`, `frozen`, `completed`), winning outcome (number, color, size).
- `bets`: Placed bets, category, contract amount, result status (`pending`, `won`, `lost`), payout credit.
- `wallet_transactions`: Double-entry audit ledger (`deposit`, `bet_placed`, `bet_payout`, `withdrawal`, `bonus`).
- `withdrawals`: Withdrawal requests, payout channel (Bank / UPI), account details, and processing status.

### Atomic PL/pgSQL Procedures
- **`place_user_bet(...)`**:
  - Employs `SELECT ... FOR UPDATE` row-level locks on the user's wallet to prevent race conditions.
  - Verifies the round is currently `active` (rejects bets during the 55s freeze state).
  - Deducts funds, logs an audit transaction, increments player turnover, and automatically evaluates VIP tier promotions.
- **`credit_wallet_deposit(...)`**:
  - Idempotently credits the player's balance upon receiving a validated gateway webhook.
- **`request_user_withdrawal(...)`**:
  - Moves funds from `balance_inr` to `locked_inr` while payout processing is underway.
- **`handle_new_user()`**:
  - Automatically provisions a user profile and ₹5,000 demo wallet upon sign-up.

---

## 🔐 Authentication System

- **Phone OTP Sign-In**: Authentic India mobile login flow (+91 prefix). Designed for MSG91 or Twilio SMS backends.
- **Google OAuth 2.0**: Single-click sign-in via Google accounts.
- **Quick Demo Login**: Frictionless sandbox mode allowing instant testing without external provider credentials.
- **Session Auto-Sync**: Persistent token storage with automated token refresh.

---

## 🚀 Getting Started & Environment Setup

### 1. Prerequisites
- Node.js $\ge 20.0.0$
- NPM $\ge 10.0.0$

### 2. Installation
```bash
git clone <repository-url>
cd wingo-royale
npm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

| Environment Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | Dev and production server port | `3000` |
| `APP_URL` | Base application URL | `http://localhost:3000` |
| `VITE_SUPABASE_URL` | Supabase Project API URL | `https://your-project.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase Anon Key | `eyJhbGciOi...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Privileged Service Role Key | `eyJhbGciOi...` |
| `CASHFREE_APP_ID` | Cashfree PG Merchant App ID | `CF_APP_ID_HERE` |
| `CASHFREE_SECRET_KEY` | Cashfree PG Merchant Secret Key | `CF_SECRET_KEY_HERE` |
| `CASHFREE_ENV` | Cashfree Mode (`TEST` or `PROD`) | `TEST` |
| `CASHFREE_PAYOUT_CLIENT_ID` | Cashfree Instant Payouts Client ID | `CF_PAYOUT_CLIENT_ID` |
| `CASHFREE_PAYOUT_SECRET` | Cashfree Instant Payouts Secret | `CF_PAYOUT_SECRET` |
| `RAZORPAY_KEY_ID` | Razorpay Merchant Key ID | `rzp_test_...` |
| `RAZORPAY_KEY_SECRET` | Razorpay Merchant Secret Key | `your_secret` |
| `MSG91_AUTH_KEY` | MSG91 SMS Gateway Auth Key | `your_msg91_key` |

*(Note: The app will automatically run in local sandbox demo mode if API keys are left blank).*

### 4. Deploy Database Schema
1. Open the [Supabase Dashboard](https://supabase.com).
2. Navigate to **SQL Editor**.
3. Paste the contents of `supabase/schema.sql` and click **Run**.

### 5. Launch the Application
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Test Suite & Verification

The codebase includes an automated unit test suite verifying mathematical fairness, split colors, payout multipliers, and VIP progression:

```bash
npm test
```

### Verified Test Cases:
1. `getNumberColor maps correctly`: Validates pure colors and split colors (`0` $\rightarrow$ Red + Violet, `5` $\rightarrow$ Green + Violet).
2. `getNumberSize maps correctly`: Validates Big (`5–9`) vs. Small (`0–4`).
3. `checkBetWin handles numbers`: Validates exact single digit match logic.
4. `checkBetWin handles colors according to rules`: Validates color matching and half-win conditions.
5. `checkBetWin handles size Big (5-9) and Small (0-4)`: Validates size boundary conditions.
6. `calculateBetPayout produces correct multipliers`: Validates $9\times$, $2\times$, $1.5\times$, and $4.5\times$ calculations.
7. `runRiskMinimizationEngine picks outcome with minimum liability`: Validates operator liability optimization.
8. `calculateVipProgress calculates tiers and percentages correctly`: Validates turnover volume thresholds and percentage calculation.

---

## 📄 License
MIT License. Built for real-time high-concurrency gaming operations.

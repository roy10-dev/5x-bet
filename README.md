# 🎰 WinGo Royale — Real-Time Color & Number Prediction Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61dafb.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v4.0-38bdf8.svg)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.21-black.svg)](https://expressjs.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e.svg)](https://supabase.com/)
[![Test Suite](https://img.shields.io/badge/Tests-8%20Passing-success.svg)](#-test-suite--verification)

WinGo Royale is an enterprise-grade, high-concurrency color and number prediction platform inspired by the popular WinGo lottery game. Engineered with a bespoke **premium casino aesthetic**, the platform features a real-time round cycle (30s, 1m, 3m, 5m), a 5-second freeze lock, an intelligent operator risk-minimization engine, a procedural Web Audio synthesizer, full-stack Express backend APIs, Supabase ACID PostgreSQL database schema, automated dual responsive interfaces (Desktop Web Workstation & Mobile Phone App Interface), and payment ledger integrations (Razorpay & UPI/IMPS).

---

## 📑 Table of Contents

1. [🌟 Complete Feature Breakdown](#-complete-feature-breakdown)
   - [Dual Responsive Interface: Web vs. Mobile Phone](#1-dual-responsive-interface-web-vs-mobile-phone)
   - [Real-Time Game Loop & Freeze Window](#2-real-time-game-loop--freeze-window)
   - [Refined Modern Casino UI](#3-refined-modern-casino-ui)
   - [Interactive Bet Slip Drawer & Multipliers](#4-interactive-bet-slip-drawer--multipliers)
   - [Interactive 'How To Play' Tutorial Carousel](#5-interactive-how-to-play-tutorial-carousel)
   - [VIP Loyalty & Turnover Progression Bar](#6-vip-loyalty--turnover-progression-bar)
   - [Fintech Wallet: Deposit & Withdrawal](#7-fintech-wallet-deposit--withdrawal)
   - [Game History, SVG Trend Chart & My Bets](#8-game-history-svg-trend-chart--my-bets)
   - [Procedural Web Audio Synthesizer](#9-procedural-web-audio-synthesizer)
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
   - [Razorpay Webhook Verification](#razorpay-webhook-verification)
6. [🗄️ Database Schema & ACID Stored Procedures](#️-database-schema--acid-stored-procedures)
   - [Database Entities](#database-entities)
   - [Atomic PL/pgSQL Procedures](#atomic-plpgsql-procedures)
7. [🔐 Authentication System](#-authentication-system)
8. [🚀 Getting Started & Environment Setup](#-getting-started--environment-setup)
9. [🧪 Test Suite & Verification](#-test-suite--verification)

---

## 🌟 Complete Feature Breakdown

### 1. Dual Responsive Interface: Web vs. Mobile Phone
- **Automatic Screen Real-Estate Adaptation**: The platform dynamically detects viewport capabilities via `useMediaQuery` (`breakpoint: 768px`) and swaps between two distinct interfaces:
  - **Desktop Web Workstation (`>= 768px`)**: An expansive 12-column dual-pane layout. Left pane houses game mode selector tabs, the live circular countdown timer, and interactive color/size/number betting boards. Right pane houses the real-time SVG outcome trendline graph, historical round records, and active bet slips.
  - **Mobile Phone App Interface (`< 768px`)**: Tailored thumb-friendly mobile layout designed for 360px–430px smartphone viewports. Features a horizontal game mode bar (30s, 1m, 3m, 5m), compact period card with digital countdown timer and recent ball badges, full-width thumb-accessible Color buttons (Green 2x, Violet 4.5x, Red 2x), Big/Small size triggers, a high-density 5x2 number grid with payout multiplier badges, and instant stake multipliers (x1, x5, x10, x20, x50, x100).

### 2. Real-Time Game Loop & Freeze Window
- **Multi-Cadence Round Intervals**: Supports 30-second, 1-minute, 3-minute, and 5-minute round cadences with synchronized period IDs (`YYYYMMDD` + 4-digit round sequence).
- **High-Precision SVG Countdown Ring**: Radial countdown gauge visualizing remaining betting seconds with smooth SVG stroke animations.
- **5-Second Freeze Lock**: When remaining time reaches $\le 5\text{s}$, the entire board enters freeze lock mode (`5, 4, 3, 2, 1`), warning sirens trigger, and betting controls are disabled to protect against front-running and arbitrage.
- **Round Result Modal**: Celebratory modal displaying the winning number, color badges, Big/Small size, and calculated user payouts with particle confetti.

### 3. Refined Modern Casino UI
- **Whitish-Beige Warm Luxury Aesthetic**: Built with warm ivory, bone, and stone surfaces (`bg-[#fbfaf8]`, stone-200 borders, stone-900 typography).
- **Dual-Color Split Badges**: Numbers `0` (Red + Violet) and `5` (Green + Violet) feature distinct linear gradient split-chip designs.
- **Responsive Top Header**: Live balance indicator, instant deposit/withdraw buttons, procedural audio toggle, and authenticated user profile chip.
- **Bottom Navigation**: Sticky 4-tab bar (Game, Activity, Promotion, Account) with active state indicators.

### 4. Interactive Bet Slip Drawer & Multipliers
- **Quick Selection Tabs**: Green, Violet, Red, Big, Small, and Numbers 0–9.
- **Stake Multipliers**: $\times 1$, $\times 5$, $\times 10$, $\times 20$, $\times 50$, $\times 100$.
- **Preset Currency Chips**: ₹10, ₹100, ₹1,000, ₹5,000 with stepper controls ($\pm 1$) for custom increments.
- **Live Net Calculation**: Shows gross bet, 2% platform commission deduction, actual contract value, and potential win payout before placing.
- **Balance Safeguards**: Automatic validation against user wallet balance with instant deposit modal prompt if funds are insufficient.

### 5. Interactive 'How To Play' Tutorial Carousel
- Accessible directly from the header help button.
- 4-step visual carousel modal:
  - **Step 1: Betting Board & Selections** — Overview of Color bets, Number bets, and Big/Small options.
  - **Step 2: Multipliers & Payouts** — Mathematical explanation of the $9\times$, $2\times$, $4.5\times$, and $1.5\times$ multipliers.
  - **Step 3: Round Timing & 5s Freeze** — The cycle, the critical 5-second freeze lock, and trade settlement.
  - **Step 4: Special Split Colors (0 & 5)** — Explains the unique rules for `0` (Red + Violet) and `5` (Green + Violet).

### 6. VIP Loyalty & Turnover Progression Bar
- **10 VIP Tiers**: Progressive loyalty rewards scaling from VIP 1 to VIP 10.
- **Visual Progress Bar**: Real-time progress bar in the **Account** tab calculating current turnover volume vs. the next tier threshold.
- **Tier Perks**: Automatic calculation of required volume, rebate multipliers, priority payout status, and dedicated VIP badges.

### 7. Fintech Wallet: Deposit & Withdrawal
- **Starting Balance**: Every new registered player starts with **₹100.00 INR**.
- **Deposit Modal**:
  - Dynamic **UPI QR Code generator** with `upi://pay` deep-links for Google Pay, PhonePe, and Paytm.
  - Quick deposit packages: ₹100, ₹500, ₹1,000, ₹5,000, ₹10,000 with tiered promotional bonuses (+2% to +10%).
  - Database-ready **Razorpay Payment Gateway** webhook stub.
- **Withdraw Modal**:
  - Real-time balance verification and live calculation of 3% TDS / platform handling fee.
  - Payout destinations: Bank Transfer (Account Number + IFSC) and UPI VPA (`username@bank`).
  - Validation ensures withdrawal amounts respect minimum requirements (₹110.00) and available balances.

### 8. Game History, SVG Trend Chart & My Bets
- **Game History Table**: Lists past round periods, winning numbers, split color badges, and Big/Small results.
- **SVG Trend Polyline Chart**: Visual trend graph plotting the sequential trajectory of outcomes (0–9) across recent rounds.
- **My Bets Ledger**: Personal round-by-round transaction log displaying bet target, contract amount, won/lost status, and credit payouts.

### 9. Procedural Web Audio Synthesizer
- Synthesizes audio natively using browser **Web Audio API** (zero external MP3/WAV assets required):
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

### In-App Developer Tools & Debuggers

1. **Instant Demo Mode**:
   - Frictionless local testing sandbox allowing immediate exploration without requiring external third-party logins.
2. **Simulated High-Concurrency Bot Engine (`mockData.ts`)**:
   - Injects realistic concurrent bets across colors, sizes, and numbers to simulate an active casino gaming floor.
3. **Dev Server API Health Inspection**:
   - Inspect live server status, environment, and Supabase connectivity:
     ```bash
     curl -s http://localhost:3000/api/health
     ```

### REST API Testing with cURL

```bash
# 1. Health & Database Connectivity Check
curl -X GET http://localhost:3000/api/health

# 2. Test Razorpay Payment Webhook Simulation
curl -X POST http://localhost:3000/api/payments/razorpay/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "event": "payment.captured",
    "payload": {
      "payment": {
        "entity": {
          "id": "pay_test_123",
          "amount": 50000,
          "status": "captured",
          "notes": { "user_id": "YOUR_USER_UUID" }
        }
      }
    }
  }'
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
│   ├── App.tsx                 # Core game state coordinator, round loop, dual views
│   ├── index.css               # Tailwind CSS v4 styling rules
│   ├── components/
│   │   ├── AuthModal.tsx       # Supabase Email & Google OAuth modal
│   │   ├── BetSlipModal.tsx    # Bottom betting drawer with chips & multipliers
│   │   ├── BettingGrid.tsx     # Desktop betting board (colors, numbers, sizes)
│   │   ├── DepositModal.tsx    # UPI QR generator & payment gateway interface
│   │   ├── Header.tsx          # Responsive navigation, wallet pill, sound, VIP
│   │   ├── HistoryAndStats.tsx # Game history, SVG trendline, My Bets table
│   │   ├── HowToPlayModal.tsx  # 4-step interactive tutorial carousel
│   │   ├── MobileGameView.tsx  # Dedicated mobile phone app interface
│   │   ├── RoundResultModal.tsx# Result announcement & payout celebration modal
│   │   ├── RoundTimerCard.tsx  # Radial timer and freeze lock display
│   │   └── WithdrawModal.tsx   # Bank & UPI withdrawal drawer with TDS breakdown
│   ├── hooks/
│   │   └── useMediaQuery.ts    # Reactive viewport breakpoint detection hook
│   ├── game/
│   │   ├── rules.ts            # Decoupled pure game engine, VIP, and risk logic
│   │   └── rules.test.ts       # 8 unit test suites running via node:test
│   ├── lib/
│   │   └── supabase.ts         # Supabase client, auth helpers, and DB persistence
│   └── utils/
│       ├── audio.ts            # Web Audio API procedural synthesizer
│       ├── mockData.ts         # Initial historical seeds & bot simulation traffic
│       └── storage.ts          # Local fallback storage and state management
├── supabase/
│   └── schema.sql              # PostgreSQL tables, RLS policies, stored procedures
└── package.json                # Project dependencies and CLI scripts
```

---

## 🌐 Backend API & Webhooks

The full-stack Express server (`server.ts`) handles API routes while serving the Vite SPA:

### Express Endpoints

1. **`GET /api/health`**
   - Returns server health, active environment, and Supabase connection flag.
2. **`POST /api/payments/razorpay/webhook`**
   - Webhook handler for Razorpay deposits.
   - Validates `x-razorpay-signature` against `RAZORPAY_WEBHOOK_SECRET`.
   - Idempotently credits user wallet via Supabase `credit_wallet_deposit` RPC.

---

## 🗄️ Database Schema & ACID Stored Procedures

Located in `supabase/schema.sql`, the PostgreSQL schema ensures complete financial integrity and transaction atomicity across 6 core tables:

### Database Entities
- **`public.profiles`**: User identity, UID, full name, avatar URL, VIP level (1–10), cumulative turnover volume, and timestamps.
- **`public.wallets`**: User wallet balance in INR (default ₹100.00), locked balance for withdrawals, currency, and updated timestamp.
- **`public.rounds`**: Period ID, game mode (30s, 1m, 3m, 5m), status (`betting`, `locked`, `settled`, `cancelled`), winning number/color/size, total pool, total payout, house profit.
- **`public.bets`**: User ID, round ID, category (`color`, `number`, `size`), target selection, points, multiplier, potential payout, status (`pending`, `won`, `lost`, `refunded`), payout amount.
- **`public.wallet_transactions`**: Double-entry ledger (`deposit`, `withdrawal`, `bet_debit`, `bet_payout`, `bonus`, `refund`), amount, balance before, balance after, reference ID, gateway.
- **`public.withdrawals`**: User ID, amount (minimum ₹110.00), payout mode (`UPI`, `IMPS`), payout target, gateway transfer ID, status (`pending`, `processing`, `completed`, `rejected`).

### Atomic PL/pgSQL Procedures
- **`place_user_bet(...)`**:
  - Employs `SELECT ... FOR UPDATE` row-level locks on the user's wallet to prevent race conditions.
  - Verifies the round is currently `active` (rejects bets during the 5s freeze state).
  - Deducts funds, logs an audit transaction, increments player turnover, and automatically evaluates VIP tier promotions.
- **`credit_wallet_deposit(...)`**:
  - Idempotently credits the player's balance upon receiving a validated gateway webhook.
- **`request_user_withdrawal(...)`**:
  - Moves funds from `balance_inr` to `locked_inr` while payout processing is underway.
- **`handle_new_user()`**:
  - Automatically provisions a user profile, a **₹100.00 INR** initial wallet, and a welcome bonus transaction upon user registration.

---

## 🔐 Authentication System

- **Email & Password Authentication**: Standard email sign-up and sign-in directly via Supabase Auth.
- **Google OAuth 2.0**: Direct sign-in using Google accounts with automatic profile avatar synchronization.
- **Session Auto-Sync**: Persistent token storage with automated token refresh and real-time state synchronization.

---

## 🚀 Getting Started & Environment Setup

### 1. Installation
```bash
npm install
```

### 2. Environment Configuration
Set up your `.env` file using `.env.example`:
```bash
VITE_SUPABASE_URL="https://fvxfzajtisnuzwnuwfki.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_ECjl8dG0bI9QgyVLLJoICg_Dxs6qmLe"
```

### 3. Deploy Database Schema
1. Open your [Supabase Dashboard](https://supabase.com).
2. Navigate to **SQL Editor**.
3. Paste the contents of `supabase/schema.sql` and click **Run**.

### 4. Launch the Application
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

import { createClient, SupabaseClient, User as SupabaseUser } from '@supabase/supabase-js';
import { buildAppRedirectUrl, parseAuthCallback, ParsedAuthCallback } from './authRedirect';

// Environment variables for client-side Supabase (supports both new publishable keys and legacy anon keys)
// Falls back to the configured project public credentials if .env is not yet created locally.
export const supabaseUrl = (
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.SUPABASE_URL ||
  'https://fvxfzajtisnuzwnuwfki.supabase.co'
) as string;

export const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_ECjl8dG0bI9QgyVLLJoICg_Dxs6qmLe'
) as string;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('placeholder') &&
  !supabaseAnonKey.includes('placeholder')
);

export const initialAuthCallback: ParsedAuthCallback =
  typeof window !== 'undefined'
    ? parseAuthCallback(window.location.search, window.location.hash)
    : {
        hasError: false,
        errorMessage: null,
        type: null,
        hasTokens: false,
        hasCode: false,
        shouldCleanUrl: false,
      };

let initialErrorConsumed = false;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface AppUserProfile {
  id: string;
  phone?: string;
  email?: string;
  name?: string;
  avatar?: string;
  uid: string;
  vipLevel: number;
  isDemo: boolean;
}

export const DEMO_USER: AppUserProfile = {
  id: 'usr_guest_demo',
  email: 'player@5xbet.com',
  name: 'Guest Player',
  uid: '4728097',
  vipLevel: 1,
  isDemo: true,
};

function formatSupabaseUser(user: SupabaseUser): AppUserProfile {
  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.full_name || user.user_metadata?.name || (user.email ? user.email.split('@')[0] : `MEMBER_${user.id.slice(0, 6)}`),
    avatar: user.user_metadata?.avatar_url || user.user_metadata?.picture,
    uid: user.user_metadata?.custom_uid || user.id.replace(/\D/g, '').slice(0, 7) || '4728097',
    vipLevel: user.user_metadata?.vip_level || 1,
    isDemo: false,
  };
}

async function ensureUserProvisioned(user: SupabaseUser): Promise<void> {
  if (!supabase) return;
  try {
    const profile = formatSupabaseUser(user);
    await supabase.from('profiles').upsert({
      id: user.id,
      uid: profile.uid,
      full_name: profile.name,
      avatar_url: profile.avatar || null,
    }, { onConflict: 'id', ignoreDuplicates: true });

    await supabase.from('wallets').upsert({
      user_id: user.id,
      balance_inr: 100.00,
      locked_inr: 0.00,
      currency: 'INR',
    }, { onConflict: 'user_id', ignoreDuplicates: true });
  } catch {
    // Database trigger or server wallet manager may handle provisioning
  }
}

export function inspectAuthCallbackInUrl(): ParsedAuthCallback {
  try {
    const live = parseAuthCallback(window.location.search, window.location.hash);
    if (live.shouldCleanUrl) return live;
    return initialAuthCallback;
  } catch {
    return initialAuthCallback;
  }
}

export function cleanAuthCallbackUrl(): void {
  try {
    const parsed = parseAuthCallback(window.location.search, window.location.hash);
    if (parsed.shouldCleanUrl) {
      window.history.replaceState({}, document.title, window.location.pathname || '/');
    }
  } catch {
    // ignore URL history errors
  }
}

export function consumeOAuthErrorFromUrl(): string | null {
  try {
    const live = parseAuthCallback(window.location.search, window.location.hash);
    if (live.hasError && live.errorMessage) {
      window.history.replaceState({}, document.title, window.location.pathname || '/');
      initialErrorConsumed = true;
      return live.errorMessage;
    }
    if (!initialErrorConsumed && initialAuthCallback.hasError && initialAuthCallback.errorMessage) {
      initialErrorConsumed = true;
      window.history.replaceState({}, document.title, window.location.pathname || '/');
      return initialAuthCallback.errorMessage;
    }
  } catch {
    // ignore URL parsing errors
  }
  return null;
}

/**
 * Authentication Helpers (Google OAuth & Email / Password only)
 */
export async function getActiveUser(): Promise<AppUserProfile | null> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const profile = formatSupabaseUser(session.user);
        localStorage.setItem('wingo_active_user', JSON.stringify(profile));
        return profile;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const profile = formatSupabaseUser(user);
        localStorage.setItem('wingo_active_user', JSON.stringify(profile));
        return profile;
      }
    } catch (e) {
      console.warn('Supabase auth retrieval failed:', e);
    }
  }

  // Fallback to local stored session (demo or guest)
  const stored = localStorage.getItem('wingo_active_user');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fallback
    }
  }
  return null;
}

export function subscribeToAuthChanges(
  callback: (user: AppUserProfile | null) => void,
  onPasswordRecovery?: () => void
): () => void {
  if (isSupabaseConfigured && supabase) {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY' && onPasswordRecovery) {
        onPasswordRecovery();
      }
      if (session?.user) {
        if (event === 'SIGNED_IN') {
          void ensureUserProvisioned(session.user);
        }
        const profile = formatSupabaseUser(session.user);
        localStorage.setItem('wingo_active_user', JSON.stringify(profile));
        callback(profile);
      } else if (event === 'SIGNED_OUT') {
        localStorage.removeItem('wingo_active_user');
        callback(null);
      } else {
        const stored = localStorage.getItem('wingo_active_user');
        callback(stored ? JSON.parse(stored) : null);
      }
    });
    return () => subscription.unsubscribe();
  }
  return () => {};
}

export async function loginWithGoogle(): Promise<{
  success: boolean;
  url?: string;
  externalUrl?: string;
  user?: AppUserProfile;
  error?: string;
}> {
  if (isSupabaseConfigured && supabase) {
    const isIframe = window.self !== window.top;
    const redirectTo = buildAppRedirectUrl(window.location.origin);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: isIframe,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });

    if (error) return { success: false, error: error.message };

    if (data?.url) {
      if (isIframe) {
        try {
          if (window.top) {
            window.top.location.href = data.url;
            return { success: true, url: data.url };
          }
        } catch {
          return {
            success: false,
            externalUrl: data.url,
            error: 'Preview frame blocked automatic redirect. Use the button below to open Google Sign-In in a new tab.',
          };
        }
      }
      return { success: true, url: data.url };
    }
    return { success: false, error: 'Google OAuth did not return a redirect URL.' };
  }

  return {
    success: false,
    error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your .env file.',
  };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ success: boolean; user?: AppUserProfile; needsConfirmation?: boolean; error?: string }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('email not confirmed')) {
        return {
          success: false,
          needsConfirmation: true,
          error: 'Email address not yet confirmed. Check your inbox or resend the verification link below.',
        };
      }
      if (msg.includes('invalid login credentials')) {
        return {
          success: false,
          error: 'Invalid email or password. If you just registered, make sure your email is confirmed first.',
        };
      }
      return { success: false, error: error.message };
    }
    if (data.user) {
      void ensureUserProvisioned(data.user);
      const user = formatSupabaseUser(data.user);
      localStorage.setItem('wingo_active_user', JSON.stringify(user));
      return { success: true, user };
    }
  }

  return {
    success: false,
    error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
  };
}

async function tryAdminAssistedSignup(
  email: string,
  password: string,
  customUid: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, customUid }),
    });
    if (res.status === 501) return { ok: false };
    const payload = await res.json();
    if (!res.ok) return { ok: false, error: payload?.error };
    return { ok: Boolean(payload?.success) };
  } catch {
    return { ok: false };
  }
}

async function isEmailAutoConfirmEnabled(): Promise<boolean | null> {
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey },
    });
    if (!res.ok) return null;
    const settings = await res.json();
    return typeof settings?.mailer_autoconfirm === 'boolean' ? settings.mailer_autoconfirm : null;
  } catch {
    return null;
  }
}

export async function signUpWithEmailPassword(
  email: string,
  password: string
): Promise<{ success: boolean; user?: AppUserProfile; needsConfirmation?: boolean; message?: string; error?: string }> {
  if (isSupabaseConfigured && supabase) {
    const cleanEmail = email.trim();
    const cleanUid = String(Math.floor(1000000 + Math.random() * 9000000));

    // 1. Prefer server-side admin registration when SUPABASE_SECRET_KEY is configured on backend
    //    so signups confirm immediately without hitting Supabase's 2 emails/hr default SMTP limit.
    const adminAttempt = await tryAdminAssistedSignup(cleanEmail, password, cleanUid);
    if (adminAttempt.ok) {
      const signInRes = await signInWithEmailPassword(cleanEmail, password);
      if (signInRes.success && signInRes.user) {
        return { success: true, user: signInRes.user, message: 'Welcome to 5XBET!' };
      }
      if (signInRes.error) {
        return { success: false, error: signInRes.error };
      }
    } else if (adminAttempt.error) {
      const errLower = adminAttempt.error.toLowerCase();
      if (errLower.includes('already') || errLower.includes('exists') || errLower.includes('registered')) {
        return {
          success: false,
          error: 'An account with this email already exists. Please switch to Log In.',
        };
      }
    }

    // 2. Fallback to standard client-side Supabase signup when no service key is configured
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: buildAppRedirectUrl(window.location.origin),
        data: {
          custom_uid: cleanUid,
          vip_level: 1,
        },
      },
    });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('rate limit') || (error as any).code === 'over_email_send_rate_limit' || (error as any).status === 429) {
        const autoConfirm = await isEmailAutoConfirmEnabled();
        if (autoConfirm === false) {
          return {
            success: false,
            error:
              'Supabase still has "Confirm email" ON (remember to click Save at the bottom of Authentication → Sign In / Providers → Email) and hit its 2 emails/hr limit. Or sign in with Google below.',
          };
        }
        return {
          success: false,
          error:
            'Supabase hit its 2 emails/hr rate limit from a recent email request. Wait a few minutes, sign in on the Log In tab if your account already exists, or use Continue with Google.',
        };
      }
      if (msg.includes('already registered')) {
        return {
          success: false,
          error: 'An account with this email already exists. Please switch to Log In.',
        };
      }
      return { success: false, error: error.message };
    }
    if (data.user) {
      // Supabase returns an empty identities array when email already exists and confirmation is enabled
      if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          success: false,
          error: 'An account with this email already exists. Please switch to Log In.',
        };
      }
      if (!data.session) {
        return {
          success: true,
          needsConfirmation: true,
          message: 'Account created! Check your email to confirm. Once you click the email link, your account is verified and you can sign in.',
        };
      }
      await ensureUserProvisioned(data.user);
      const user = formatSupabaseUser(data.user);
      localStorage.setItem('wingo_active_user', JSON.stringify(user));

      return { success: true, user, message: 'Welcome to 5XBET!' };
    }
  }

  return {
    success: false,
    error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
  };
}

export async function verifyEmailOtpCode(
  email: string,
  token: string
): Promise<{ success: boolean; user?: AppUserProfile; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'signup',
  });
  if (error) {
    return { success: false, error: error.message };
  }
  if (data.user) {
    await ensureUserProvisioned(data.user);
    const user = formatSupabaseUser(data.user);
    localStorage.setItem('wingo_active_user', JSON.stringify(user));
    return { success: true, user };
  }
  return { success: false, error: 'Verification succeeded, please log in with your email and password.' };
}

export async function resendSignupConfirmation(
  email: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase is not configured.' };
  }
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: {
      emailRedirectTo: buildAppRedirectUrl(window.location.origin),
    },
  });
  if (error) {
    if (error.message.toLowerCase().includes('rate limit') || (error as any).status === 429) {
      return {
        success: false,
        error: 'Supabase email rate limit reached (2 emails/hr on default SMTP). Disable "Confirm email" in Supabase Auth settings for instant testing.',
      };
    }
    return { success: false, error: error.message };
  }
  return { success: true, message: 'Confirmation email resent! Please check your inbox and spam folder.' };
}

export async function sendPasswordResetEmail(
  email: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase is not configured.' };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: buildAppRedirectUrl(window.location.origin),
  });
  if (error) {
    if (error.message.toLowerCase().includes('rate limit') || (error as any).status === 429) {
      return {
        success: false,
        error: 'Supabase email rate limit reached. Please wait a bit before requesting another reset email.',
      };
    }
    return { success: false, error: error.message };
  }
  return { success: true, message: 'Password reset link sent! Check your email inbox.' };
}

export async function updateAccountPassword(
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase is not configured.' };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function logoutUser(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }
  localStorage.removeItem('wingo_active_user');
}

/**
 * ============================================================================
 * SUPABASE DATABASE PERSISTENCE HELPERS
 * Links app directly to public.wallets, public.profiles, public.bets, public.wallet_transactions
 * ============================================================================
 */

export interface UserWalletData {
  balance: number;
  locked: number;
  totalVolume: number;
  vipLevel: number;
}

export async function fetchUserWalletAndProfile(userId: string): Promise<UserWalletData | null> {
  const safeUserId = userId || 'usr_guest_demo';

  // 1. Authoritative Server Wallet Endpoint (always succeeds with at least 100 INR)
  try {
    const res = await fetch(`/api/wallet/${encodeURIComponent(safeUserId)}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.success && data.wallet) {
        return {
          balance: Number(data.wallet.balance),
          locked: Number(data.wallet.locked || 0),
          totalVolume: Number(data.wallet.totalVolume || 0),
          vipLevel: Number(data.wallet.vipLevel || 1),
        };
      }
    }
  } catch (serverErr) {
    console.warn('[Wallet Client] Server wallet fetch fallback to local/database:', serverErr);
  }

  // 2. Direct Supabase fallback
  if (isSupabaseConfigured && supabase) {
    try {
      let { data: wallet } = await supabase
        .from('wallets')
        .select('balance_inr, locked_inr')
        .eq('user_id', safeUserId)
        .maybeSingle();

      const { data: profile } = await supabase
        .from('profiles')
        .select('total_bet_volume, vip_level')
        .eq('id', safeUserId)
        .maybeSingle();

      const balance = wallet ? Number(wallet.balance_inr) : 100.00;
      const locked = wallet ? Number(wallet.locked_inr) : 0.00;
      const totalVolume = profile ? Number(profile.total_bet_volume) : 0.00;
      const vipLevel = profile ? Number(profile.vip_level) : 1;

      return { balance, locked, totalVolume, vipLevel };
    } catch (err) {
      console.warn('Failed to fetch user wallet from Supabase directly:', err);
    }
  }

  return { balance: 100.00, locked: 0, totalVolume: 0, vipLevel: 1 };
}

export async function recordBetInSupabase(params: {
  userId: string;
  roundId: string;
  category: string;
  target: string;
  points: number;
  multiplier: number;
  potentialPayout: number;
  currentBalance: number;
}): Promise<{ success: boolean; newBalance?: number; betId?: string }> {
  if (!isSupabaseConfigured || !supabase) return { success: false };

  try {
    // Attempt stored procedure first
    const { data: rpcData, error: rpcError } = await supabase.rpc('place_user_bet', {
      p_user_id: params.userId,
      p_round_id: params.roundId,
      p_category: params.category,
      p_target: params.target,
      p_points: params.points,
      p_multiplier: params.multiplier,
    });

    if (!rpcError && rpcData?.success) {
      return {
        success: true,
        newBalance: Number(rpcData.new_balance),
        betId: rpcData.bet_id,
      };
    }

    // Fallback direct SQL row mutations
    const newBalance = Math.max(0, params.currentBalance - params.points);

    // 1. Insert into public.bets
    const { data: betData } = await supabase
      .from('bets')
      .insert({
        user_id: params.userId,
        round_id: params.roundId,
        category: params.category,
        target: params.target,
        points: params.points,
        multiplier: params.multiplier,
        potential_payout: params.potentialPayout,
        status: 'pending',
      })
      .select('id')
      .single();

    const betId = betData?.id || `bet_${Date.now()}`;

    // 2. Deduct from public.wallets
    await supabase
      .from('wallets')
      .update({ balance_inr: newBalance, updated_at: new Date().toISOString() })
      .eq('user_id', params.userId);

    // 3. Insert audit ledger row in public.wallet_transactions
    await supabase.from('wallet_transactions').insert({
      user_id: params.userId,
      type: 'bet_debit',
      amount: params.points,
      balance_before: params.currentBalance,
      balance_after: newBalance,
      reference_id: betId,
      details: `Placed Bet on ${params.category.toUpperCase()} (${params.target.toUpperCase()})`,
    });

    // 4. Update turnover in profiles
    try {
      const { data: p } = await supabase.from('profiles').select('total_bet_volume').eq('id', params.userId).single();
      const currentVol = p ? Number(p.total_bet_volume) : 0;
      await supabase.from('profiles').update({
        total_bet_volume: currentVol + params.points,
        updated_at: new Date().toISOString(),
      }).eq('id', params.userId);
    } catch {
      // ignore
    }

    return { success: true, newBalance, betId };
  } catch (err) {
    console.warn('Error recording bet to Supabase:', err);
    return { success: false };
  }
}

export async function settleBetInSupabase(params: {
  userId: string;
  betId?: string;
  roundId: string;
  won: boolean;
  payoutAmount: number;
  currentBalance: number;
}): Promise<number> {
  if (!isSupabaseConfigured || !supabase) return params.currentBalance;

  try {
    const status = params.won ? 'won' : 'lost';

    // Update bet status
    if (params.betId) {
      await supabase
        .from('bets')
        .update({
          status,
          payout_amount: params.payoutAmount,
        })
        .eq('id', params.betId);
    }

    if (params.won && params.payoutAmount > 0) {
      const newBalance = params.currentBalance + params.payoutAmount;

      await supabase
        .from('wallets')
        .update({ balance_inr: newBalance, updated_at: new Date().toISOString() })
        .eq('user_id', params.userId);

      await supabase.from('wallet_transactions').insert({
        user_id: params.userId,
        type: 'bet_payout',
        amount: params.payoutAmount,
        balance_before: params.currentBalance,
        balance_after: newBalance,
        reference_id: params.betId || `round_${params.roundId}`,
        details: `Round ${params.roundId.slice(-4)} Win Payout`,
      });

      return newBalance;
    }
  } catch (err) {
    console.warn('Error settling bet in Supabase:', err);
  }

  return params.currentBalance;
}

export async function recordDepositInSupabase(params: {
  userId: string;
  amount: number;
  method: string;
  currentBalance: number;
}): Promise<number> {
  let newBalance = params.currentBalance + params.amount;

  // 1. Authoritative Server Wallet Sync
  try {
    const res = await fetch('/api/wallet/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: params.userId,
        amount: params.amount,
        method: params.method,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success && data.newBalance !== undefined) {
        newBalance = data.newBalance;
      }
    }
  } catch (err) {
    console.warn('[Deposit Sync Warning]', err);
  }

  // 2. Supabase direct write if configured
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('wallets')
        .update({ balance_inr: newBalance, updated_at: new Date().toISOString() })
        .eq('user_id', params.userId);

      await supabase.from('wallet_transactions').insert({
        user_id: params.userId,
        type: 'deposit',
        amount: params.amount,
        balance_before: params.currentBalance,
        balance_after: newBalance,
        reference_id: `DEP_${Date.now()}`,
        gateway: params.method.toLowerCase(),
        details: `Deposit via ${params.method}`,
      });
    } catch (err) {
      console.warn('Error recording deposit to Supabase directly:', err);
    }
  }

  return newBalance;
}

export async function recordWithdrawalInSupabase(params: {
  userId: string;
  amount: number;
  payoutMode: string;
  payoutTarget: string;
  currentBalance: number;
}): Promise<number> {
  let newBalance = Math.max(0, params.currentBalance - params.amount);

  // 1. Authoritative Server Wallet Sync
  try {
    const res = await fetch('/api/wallet/withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: params.userId,
        amount: params.amount,
        payoutMode: params.payoutMode,
        payoutTarget: params.payoutTarget,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success && data.newBalance !== undefined) {
        newBalance = data.newBalance;
      }
    }
  } catch (err) {
    console.warn('[Withdrawal Sync Warning]', err);
  }

  // 2. Supabase direct write if configured
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: wRow } = await supabase
        .from('withdrawals')
        .insert({
          user_id: params.userId,
          amount: params.amount,
          payout_mode: params.payoutMode,
          payout_target: params.payoutTarget,
          status: 'pending',
        })
        .select('id')
        .single();

      await supabase
        .from('wallets')
        .update({ balance_inr: newBalance, updated_at: new Date().toISOString() })
        .eq('user_id', params.userId);

      await supabase.from('wallet_transactions').insert({
        user_id: params.userId,
        type: 'withdrawal',
        amount: params.amount,
        balance_before: params.currentBalance,
        balance_after: newBalance,
        reference_id: wRow?.id || `WTH_${Date.now()}`,
        details: `Withdrawal via ${params.payoutMode} to ${params.payoutTarget}`,
      });
    } catch (err) {
      console.warn('Error recording withdrawal to Supabase directly:', err);
    }
  }

  return newBalance;
}

export async function fetchUserTransactionsFromSupabase(userId: string): Promise<any[]> {
  const safeUserId = userId || 'usr_guest_demo';

  // 1. Fetch from server authoritative endpoint
  try {
    const res = await fetch(`/api/wallet/${encodeURIComponent(safeUserId)}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.success && Array.isArray(data.transactions) && data.transactions.length > 0) {
        return data.transactions.map((tx: any) => {
          const details = tx.details || 'Wallet activity';
          const referenceId = tx.reference_id || undefined;
          const match = String(details).match(/(?:Round|Period)\s*#(\d{6,})/i)
            || (referenceId ? String(referenceId).match(/(?:win|round)_(\d{6,})(?:_|$)/i) : null);
          return {
            id: tx.id,
            type: tx.type === 'bet_debit' ? 'bet_deduct' : tx.type,
            amount: Number(tx.amount),
            balanceAfter: Number(tx.balance_after),
            method: tx.gateway || 'UPI',
            details,
            roundId: tx.round_id || (match ? match[1] : undefined),
            referenceId,
            timestamp: new Date(tx.created_at || Date.now()).getTime(),
          };
        });
      }
    }
  } catch (err) {
    console.warn('[Transaction Sync Warning]', err);
  }

  // 2. Direct Supabase query fallback (UUID user IDs only)
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safeUserId);
  if (isSupabaseConfigured && supabase && isUuid) {
    try {
      const { data, error } = await supabase
        .from('wallet_transactions')
        .select('*')
        .eq('user_id', safeUserId)
        .order('created_at', { ascending: false })
        .limit(30);

      if (error || !data) return [];
      return data.map((tx) => {
        const details = tx.details || 'Wallet activity';
        const referenceId = tx.reference_id || undefined;
        const match = String(details).match(/(?:Round|Period)\s*#(\d{6,})/i)
          || (referenceId ? String(referenceId).match(/(?:win|round)_(\d{6,})(?:_|$)/i) : null);
        return {
          id: tx.id,
          type: tx.type === 'bet_debit' ? 'bet_deduct' : tx.type,
          amount: Number(tx.amount),
          balanceAfter: Number(tx.balance_after),
          method: tx.gateway || 'UPI',
          details,
          roundId: match ? match[1] : undefined,
          referenceId,
          timestamp: new Date(tx.created_at).getTime(),
        };
      });
    } catch {
      return [];
    }
  }

  return [];
}

export async function recordRoundInSupabase(params: {
  roundId: string;
  gameMode: string;
  winningNumber: number;
  winningColor: string;
  winningSize: string;
  totalPool: number;
  totalPayout: number;
  houseProfit: number;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;

  try {
    const now = new Date();
    const freezeTime = new Date(now.getTime() - 5000).toISOString();
    const endTime = now.toISOString();

    await supabase.from('rounds').upsert({
      id: params.roundId,
      game_mode: params.gameMode || '1m',
      status: 'settled',
      freeze_time: freezeTime,
      end_time: endTime,
      winning_number: params.winningNumber,
      winning_color: params.winningColor,
      winning_size: params.winningSize,
      total_pool: params.totalPool,
      total_payout: params.totalPayout,
      house_profit: params.houseProfit,
    }, { onConflict: 'id' });
  } catch (err) {
    console.warn('Error recording round in Supabase:', err);
  }
}

export async function fetchRoundsFromSupabase(): Promise<any[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  try {
    const { data, error } = await supabase
      .from('rounds')
      .select('*')
      .eq('status', 'settled')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error || !data || data.length === 0) return [];
    return data.map((r) => ({
      roundId: r.id,
      winningNumber: r.winning_number,
      color: r.winning_color,
      size: r.winning_size,
      totalPool: Number(r.total_pool),
      totalParticipants: 750,
      houseLiability: Number(r.total_payout),
      timestamp: new Date(r.created_at).getTime(),
    }));
  } catch {
    return [];
  }
}

export async function fetchUserBetsFromSupabase(userId: string): Promise<any[]> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId || '');
  if (!isSupabaseConfigured || !supabase || !isUuid) return [];

  try {
    const { data, error } = await supabase
      .from('bets')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error || !data || data.length === 0) return [];
    return data.map((b) => {
      const stake = Number(b.points);
      const payout = Number(b.payout_amount || 0);
      const upperStatus = String(b.status || 'pending').toUpperCase();
      const status =
        upperStatus === 'WON' || upperStatus === 'LOST' || upperStatus === 'REFUNDED'
          ? upperStatus
          : 'PENDING';
      const ts = new Date(b.created_at).getTime();
      const target = b.category === 'number' ? Number(b.target) : b.target;
      return {
        id: b.id,
        roundId: b.round_id,
        periodId: b.round_id,
        category: b.category,
        target,
        selection: `${b.category}: ${String(target)}`,
        amount: stake,
        stake,
        multiplier: Number(b.multiplier),
        potentialPayout: Number(b.potential_payout),
        payoutAmount: payout,
        payout,
        netProfit: status === 'PENDING' ? 0 : status === 'REFUNDED' ? 0 : payout - stake,
        status,
        won: status === 'WON',
        placedAt: ts,
        timestamp: ts,
      };
    });
  } catch {
    return [];
  }
}

/**
 * ----------------------------------------------------------------------------
 * Authoritative Server-Side Game Engine API Client
 * ----------------------------------------------------------------------------
 */
export async function fetchAuthoritativeGameState() {
  try {
    const res = await fetch('/api/game/state');
    if (!res.ok) throw new Error('Failed to fetch game state');
    return await res.json();
  } catch (err) {
    console.warn('[Server State Fallback]', err);
    return null;
  }
}

export async function placeBetOnServer(params: {
  userId: string;
  userName?: string;
  roundId: string;
  category: string;
  target: string | number;
  amount: number;
  multiplier: number;
}) {
  const res = await fetch('/api/game/bet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return await res.json();
}

export async function createRazorpayOrder(amount: number, userId?: string) {
  const res = await fetch('/api/payments/razorpay/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount, userId }),
  });
  return await res.json();
}

export async function verifyRazorpayPayment(data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  amount: number;
  userId?: string;
}) {
  const res = await fetch('/api/payments/razorpay/verify-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return await res.json();
}


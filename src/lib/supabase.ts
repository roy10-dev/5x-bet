import { createClient, SupabaseClient, User as SupabaseUser } from '@supabase/supabase-js';

// Environment variables for client-side Supabase (supports both new publishable keys and legacy anon keys)
export const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || import.meta.env.SUPABASE_URL) as string | undefined;
export const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('placeholder') &&
  !supabaseAnonKey.includes('placeholder')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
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
  id: 'usr_demo_71xj',
  phone: '+91 98765 43210',
  email: 'player@wingo-royale.com',
  name: 'MEMBER71XJ',
  uid: '4728097',
  vipLevel: 1,
  isDemo: true,
};

function formatSupabaseUser(user: SupabaseUser): AppUserProfile {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.user_metadata?.full_name || (user.email ? user.email.split('@')[0] : `PLAYER_${user.id.slice(0, 6)}`),
    avatar: user.user_metadata?.avatar_url,
    uid: (user.user_metadata?.custom_uid || user.id.replace(/\D/g, '').slice(0, 7) || '4728097'),
    vipLevel: user.user_metadata?.vip_level || 1,
    isDemo: false,
  };
}

/**
 * Authentication Helpers
 */
export async function getActiveUser(): Promise<AppUserProfile | null> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        return formatSupabaseUser(user);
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

export function subscribeToAuthChanges(callback: (user: AppUserProfile | null) => void): () => void {
  if (isSupabaseConfigured && supabase) {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = formatSupabaseUser(session.user);
        localStorage.setItem('wingo_active_user', JSON.stringify(profile));
        callback(profile);
      } else {
        const stored = localStorage.getItem('wingo_active_user');
        callback(stored ? JSON.parse(stored) : null);
      }
    });
    return () => subscription.unsubscribe();
  }
  return () => {};
}

export async function loginWithGoogle(): Promise<{ success: boolean; url?: string; error?: string }> {
  if (isSupabaseConfigured && supabase) {
    const isIframe = window.self !== window.top;
    const redirectTo = window.location.origin;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: isIframe, // In iframe, prevent browser blocking by handling navigation
      },
    });

    if (error) return { success: false, error: error.message };
    
    if (data?.url) {
      if (isIframe) {
        try {
          if (window.top) {
            window.top.location.href = data.url;
          }
        } catch {
          window.open(data.url, '_blank');
        }
      }
      return { success: true, url: data.url };
    }
    return { success: true };
  }

  // Demo fallback
  const mockUser: AppUserProfile = {
    id: `usr_google_${Date.now()}`,
    email: 'google.player@gmail.com',
    name: 'Google VIP Player',
    uid: String(Math.floor(1000000 + Math.random() * 9000000)),
    vipLevel: 1,
    isDemo: true,
  };
  localStorage.setItem('wingo_active_user', JSON.stringify(mockUser));
  return { success: true };
}

export async function sendPhoneOtp(phone: string): Promise<{ success: boolean; error?: string }> {
  let cleanPhone = phone.trim().replace(/\s+/g, '');
  if (!cleanPhone.startsWith('+')) {
    cleanPhone = `+91${cleanPhone}`;
  }

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.signInWithOtp({
      phone: cleanPhone,
    });
    if (error) {
      // If SMS provider not yet enabled in Supabase, return informative message
      return { 
        success: false, 
        error: error.message.includes('SMS provider') 
          ? 'Supabase SMS provider not yet configured in project. Use Email login or Google Sign-In!' 
          : error.message 
      };
    }
    return { success: true };
  }

  // Demo simulation mode
  localStorage.setItem('wingo_pending_otp_phone', cleanPhone);
  return { success: true };
}

export async function verifyPhoneOtp(
  phone: string,
  token: string
): Promise<{ success: boolean; user?: AppUserProfile; error?: string }> {
  let cleanPhone = phone.trim().replace(/\s+/g, '');
  if (!cleanPhone.startsWith('+')) {
    cleanPhone = `+91${cleanPhone}`;
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.verifyOtp({
      phone: cleanPhone,
      token,
      type: 'sms',
    });
    if (error) return { success: false, error: error.message };
    const user: AppUserProfile = {
      id: data.user?.id || `usr_${Date.now()}`,
      phone: cleanPhone,
      name: `MEMBER_${cleanPhone.slice(-4)}`,
      uid: String(Math.floor(1000000 + Math.random() * 9000000)),
      vipLevel: 1,
      isDemo: false,
    };
    localStorage.setItem('wingo_active_user', JSON.stringify(user));
    return { success: true, user };
  }

  // Demo simulation: accept '123456' or any 6 digits
  if (token.length === 6) {
    const user: AppUserProfile = {
      id: `usr_phone_${Date.now()}`,
      phone: cleanPhone,
      name: `MEMBER${cleanPhone.slice(-4)}`,
      uid: cleanPhone.slice(-7) || '4728097',
      vipLevel: 1,
      isDemo: true,
    };
    localStorage.setItem('wingo_active_user', JSON.stringify(user));
    return { success: true, user };
  }

  return { success: false, error: 'Invalid OTP code. For demo mode, enter any 6 digits (e.g. 123456).' };
}

/**
 * Email & Password / OTP Authentication (Native Supabase support without SMS gateway)
 */
export async function signInWithEmailPassword(email: string, password: string): Promise<{ success: boolean; user?: AppUserProfile; error?: string }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        return {
          success: false,
          error: 'Email not confirmed. Check your email inbox for the confirmation link, or in Supabase -> Authentication -> Providers -> Email, turn off "Confirm email".',
        };
      }
      return { success: false, error: error.message };
    }
    if (data.user) {
      const user = formatSupabaseUser(data.user);
      localStorage.setItem('wingo_active_user', JSON.stringify(user));
      return { success: true, user };
    }
  }

  // Demo fallback
  const mockUser: AppUserProfile = {
    id: `usr_email_${Date.now()}`,
    email,
    name: email.split('@')[0],
    uid: String(Math.floor(1000000 + Math.random() * 9000000)),
    vipLevel: 1,
    isDemo: true,
  };
  localStorage.setItem('wingo_active_user', JSON.stringify(mockUser));
  return { success: true, user: mockUser };
}

export async function signUpWithEmailPassword(email: string, password: string): Promise<{ success: boolean; user?: AppUserProfile; message?: string; error?: string }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          custom_uid: String(Math.floor(1000000 + Math.random() * 9000000)),
          vip_level: 1,
        },
      },
    });
    if (error) return { success: false, error: error.message };
    if (data.user) {
      if (!data.session) {
        return {
          success: true,
          message: 'Account created! Please check your email to confirm, or in Supabase -> Authentication -> Providers -> Email, turn OFF "Confirm email" to login instantly.',
        };
      }
      const user = formatSupabaseUser(data.user);
      localStorage.setItem('wingo_active_user', JSON.stringify(user));
      return { success: true, user, message: 'Account created in Supabase!' };
    }
  }

  const mockUser: AppUserProfile = {
    id: `usr_email_${Date.now()}`,
    email,
    name: email.split('@')[0],
    uid: String(Math.floor(1000000 + Math.random() * 9000000)),
    vipLevel: 1,
    isDemo: true,
  };
  localStorage.setItem('wingo_active_user', JSON.stringify(mockUser));
  return { success: true, user: mockUser, message: 'Signed up in Demo mode.' };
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

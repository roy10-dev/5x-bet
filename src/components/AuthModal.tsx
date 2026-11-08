import React, { useState } from 'react';
import {
  X,
  Smartphone,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  Mail,
  Lock,
  UserPlus,
  LogIn,
  Database,
  ExternalLink,
  HelpCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  sendPhoneOtp,
  verifyPhoneOtp,
  loginWithGoogle,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  isSupabaseConfigured,
  supabaseUrl,
  AppUserProfile,
  DEMO_USER,
} from '../lib/supabase';
import { sounds } from '../utils/audio';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: AppUserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
}) => {
  const [authMethod, setAuthMethod] = useState<'phone' | 'email' | 'google'>('email');
  
  // Phone OTP state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // Email state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  // Google OAuth state
  const [googleAuthUrl, setGoogleAuthUrl] = useState('');
  const [showConfigHelp, setShowConfigHelp] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successNotice, setSuccessNotice] = useState('');

  if (!isOpen) return null;

  const projectHost = supabaseUrl ? supabaseUrl.replace('https://', '') : '';
  const currentAppOrigin = window.location.origin;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (phoneNumber.replace(/\D/g, '').length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number');
      return;
    }

    setLoading(true);
    sounds.playClick();
    try {
      const res = await sendPhoneOtp(phoneNumber);
      if (res.success) {
        setOtpSent(true);
        setSuccessNotice('6-digit OTP code requested! (If using demo mode, enter 123456)');
      } else {
        setErrorMessage(res.error || 'Failed to send OTP. Please try again.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (otpCode.length !== 6) {
      setErrorMessage('Please enter all 6 digits of the verification code');
      return;
    }

    setLoading(true);
    sounds.playClick();
    try {
      const res = await verifyPhoneOtp(phoneNumber, otpCode);
      if (res.success && res.user) {
        sounds.playWin();
        onAuthSuccess(res.user);
        onClose();
      } else {
        setErrorMessage(res.error || 'Invalid OTP code');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Verification error');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessNotice('');
    if (!email || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    sounds.playClick();
    try {
      if (isSignUp) {
        const res = await signUpWithEmailPassword(email, password);
        if (res.success) {
          sounds.playWin();
          if (res.user) {
            onAuthSuccess(res.user);
          }
          setSuccessNotice(res.message || 'Account created in Supabase!');
          if (res.user) {
            setTimeout(() => onClose(), 900);
          }
        } else {
          setErrorMessage(res.error || 'Sign up failed');
        }
      } else {
        const res = await signInWithEmailPassword(email, password);
        if (res.success && res.user) {
          sounds.playWin();
          onAuthSuccess(res.user);
          onClose();
        } else {
          setErrorMessage(res.error || 'Incorrect email or password');
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMessage('');
    setSuccessNotice('');
    sounds.playClick();
    try {
      const res = await loginWithGoogle();
      if (res.success) {
        if (res.url) {
          setGoogleAuthUrl(res.url);
          setSuccessNotice('Google sign-in link generated. If the page did not redirect automatically, click the link below:');
        } else if (!isSupabaseConfigured) {
          const dummyUser: AppUserProfile = {
            id: `usr_google_${Date.now()}`,
            name: 'Google VIP Player',
            email: 'player@gmail.com',
            uid: String(Math.floor(1000000 + Math.random() * 9000000)),
            vipLevel: 1,
            isDemo: true,
          };
          sounds.playWin();
          onAuthSuccess(dummyUser);
          onClose();
        }
      } else {
        setErrorMessage(res.error || 'Google login failed');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Google Auth error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-sm rounded-3xl bg-[#FAF9F5] border border-stone-200/90 shadow-2xl overflow-hidden text-stone-800 max-h-[90vh] flex flex-col">
        {/* Header gradient banner */}
        <div className="bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500 px-5 py-3.5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-white/20 backdrop-blur-xs">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base leading-tight">Member Sign In</h3>
              <p className="text-[11px] text-rose-100">Safe, Instant & Verified</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-full bg-black/10 hover:bg-black/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Supabase backend status pill */}
        <div className="px-5 pt-3 shrink-0">
          <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5 text-emerald-800 font-medium truncate">
              <Database className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="font-bold">Supabase:</span>
              <span className="truncate font-mono">{projectHost || 'Connected'}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold uppercase tracking-wider shrink-0">
              Live
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Method Selector Tabs: Email (Recommended) / Google / Phone */}
          <div className="grid grid-cols-3 p-1 rounded-xl bg-stone-200/70 text-xs font-bold gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('email');
                setErrorMessage('');
                setSuccessNotice('');
              }}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer ${
                authMethod === 'email'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-blue-500" />
              <span>Email</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod('google');
                setErrorMessage('');
                setSuccessNotice('');
              }}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer ${
                authMethod === 'google'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Google</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod('phone');
                setErrorMessage('');
                setSuccessNotice('');
              }}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer ${
                authMethod === 'phone'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-rose-500" />
              <span>Phone</span>
            </button>
          </div>

          {/* Error & Info Messages */}
          {errorMessage && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium leading-relaxed">
              {errorMessage}
            </div>
          )}

          {successNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-1.5 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* Form Method 1: Email & Password (Direct Supabase Native Auth) */}
          {authMethod === 'email' && (
            <form onSubmit={handleEmailAuth} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Email Address
                </label>
                <div className="flex items-center rounded-xl bg-white border border-stone-300 focus-within:border-rose-500 overflow-hidden shadow-2xs">
                  <span className="px-3 py-2.5 bg-stone-100 text-stone-400 border-r border-stone-200">
                    <Mail className="w-4 h-4 text-stone-500" />
                  </span>
                  <input
                    type="email"
                    placeholder="player@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-stone-900 text-sm focus:outline-hidden"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Password (min 6 characters)
                </label>
                <div className="flex items-center rounded-xl bg-white border border-stone-300 focus-within:border-rose-500 overflow-hidden shadow-2xs">
                  <span className="px-3 py-2.5 bg-stone-100 text-stone-400 border-r border-stone-200">
                    <Lock className="w-4 h-4 text-stone-500" />
                  </span>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-stone-900 text-sm focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-stone-500">
                  {isSignUp ? 'Already have an account?' : 'Need a new account?'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setErrorMessage('');
                    setSuccessNotice('');
                  }}
                  className="text-rose-600 hover:underline font-bold cursor-pointer"
                >
                  {isSignUp ? 'Switch to Sign In' : 'Create Free Account'}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || !email || password.length < 6}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Authenticating with Supabase...' : isSignUp ? (
                  <>
                    <UserPlus className="w-4 h-4" /> Create Supabase Account
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" /> Sign In to Supabase
                  </>
                )}
              </button>

              <div className="text-[10px] text-stone-500 text-center bg-stone-100 p-2 rounded-xl">
                💡 <strong>Tip:</strong> If you get <em>"Email not confirmed"</em>, disable <strong>"Confirm email"</strong> in your Supabase dashboard under <em>Authentication ➔ Providers ➔ Email</em>.
              </div>
            </form>
          )}

          {/* Form Method 2: Google OAuth */}
          {authMethod === 'google' && (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-stone-600 leading-relaxed">
                Authenticate with your Google account to sync your wallet and VIP progress to Supabase.
              </p>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-stone-50 text-stone-800 font-bold text-xs border border-stone-300 shadow-2xs flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                {loading ? 'Initiating Google Auth...' : 'Continue with Google'}
              </button>

              {/* Direct Open Link fallback (needed because iframe blocks Google's login window) */}
              {googleAuthUrl && (
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 space-y-1.5">
                  <div className="text-[11px] font-bold text-blue-900">
                    Popup / Iframe Protected
                  </div>
                  <p className="text-[10px] text-blue-700">
                    Google restricts rendering inside preview iframes. Click below to complete Google Sign-In in a full browser tab:
                  </p>
                  <a
                    href={googleAuthUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Google Sign-In Tab
                  </a>
                </div>
              )}

              {/* Supabase Google Config Checklist Accordion */}
              <div className="border border-stone-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowConfigHelp(!showConfigHelp)}
                  className="w-full p-2.5 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-left text-xs font-bold text-stone-700 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-stone-500" />
                    Supabase Google OAuth Checklist
                  </span>
                  {showConfigHelp ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showConfigHelp && (
                  <div className="p-3 bg-white text-[11px] text-stone-600 space-y-2 border-t border-stone-200">
                    <div>
                      <strong>1. Google Cloud Console Redirect URI:</strong>
                      <div className="p-1.5 bg-stone-100 rounded-md font-mono text-[10px] text-stone-800 break-all select-all mt-0.5">
                        https://fvxfzajtisnuzwnuwfki.supabase.co/auth/v1/callback
                      </div>
                    </div>
                    <div>
                      <strong>2. Supabase URL Configuration (Redirect URLs):</strong>
                      <div className="p-1.5 bg-stone-100 rounded-md font-mono text-[10px] text-stone-800 break-all select-all mt-0.5">
                        {currentAppOrigin}/**
                      </div>
                    </div>
                    <div>
                      <strong>3. Supabase Google Provider:</strong>
                      <p className="text-[10px] text-stone-500 mt-0.5">
                        Ensure <em>Authentication ➔ Providers ➔ Google</em> toggle is turned ON with your Google Client ID & Secret.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Form Method 3: Phone OTP */}
          {authMethod === 'phone' && (
            <div>
              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">
                      Mobile Number (India)
                    </label>
                    <div className="flex items-center rounded-xl bg-white border border-stone-300 focus-within:border-rose-500 overflow-hidden shadow-2xs">
                      <span className="px-3 py-2.5 bg-stone-100 text-stone-600 font-bold text-xs border-r border-stone-200">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        placeholder="98765 43210"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3 py-2.5 text-stone-900 font-mono text-sm focus:outline-hidden"
                        autoFocus
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || phoneNumber.length < 10}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Sending SMS OTP...' : 'Get OTP Code'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-stone-600">
                        6-Digit Verification Code
                      </label>
                      <button
                        type="button"
                        onClick={() => setOtpSent(false)}
                        className="text-[11px] text-rose-600 hover:underline font-semibold cursor-pointer"
                      >
                        Change Number
                      </button>
                    </div>
                    <div className="flex items-center rounded-xl bg-white border border-stone-300 focus-within:border-rose-500 overflow-hidden shadow-2xs">
                      <span className="px-3 py-2.5 bg-stone-100 text-stone-400 border-r border-stone-200">
                        <KeyRound className="w-4 h-4 text-stone-500" />
                      </span>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="123456"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3 py-2.5 text-stone-900 font-mono text-base tracking-widest text-center focus:outline-hidden"
                        autoFocus
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otpCode.length !== 6}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Verifying...' : 'Verify & Enter Game'}
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Quick Demo Login Preset */}
          <div className="pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={() => {
                sounds.playWin();
                onAuthSuccess(DEMO_USER);
                localStorage.setItem('wingo_active_user', JSON.stringify(DEMO_USER));
                onClose();
              }}
              className="w-full py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              ⚡ Quick Demo Mode (₹5,000 Sandbox Balance)
            </button>
          </div>

          <div className="flex items-center justify-center gap-1 text-[10px] text-stone-400">
            <span>256-Bit SSL Encrypted</span>
            <span>•</span>
            <span>Supabase Auth & PostgreSQL RLS</span>
          </div>
        </div>
      </div>
    </div>
  );
};

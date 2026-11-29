import React, { useState } from 'react';
import {
  X,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Zap,
  ExternalLink,
  KeyRound,
} from 'lucide-react';
import {
  loginWithGoogle,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  resendSignupConfirmation,
  sendPasswordResetEmail,
  verifyEmailOtpCode,
  updateAccountPassword,
  AppUserProfile,
} from '../lib/supabase';
import { sounds } from '../utils/audio';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: AppUserProfile) => void;
  promptNotice?: string;
  initialTab?: 'signin' | 'signup' | 'recovery';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  promptNotice,
  initialTab = 'signin',
}) => {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'recovery'>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [oauthExternalUrl, setOauthExternalUrl] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      if (initialTab) setActiveTab(initialTab);
      setErrorMessage('');
      setSuccessNotice('');
      setNeedsConfirmation(false);
      setOauthExternalUrl(null);
      setOtpCode('');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const resetFormState = () => {
    setErrorMessage('');
    setSuccessNotice('');
    setNeedsConfirmation(false);
    setOauthExternalUrl(null);
  };

  const handleTabChange = (tab: 'signin' | 'signup') => {
    sounds.playClick();
    setActiveTab(tab);
    resetFormState();
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    resetFormState();
    sounds.playClick();
    try {
      const res = await loginWithGoogle();
      if (res.success) {
        if (res.user) {
          sounds.playWin();
          onAuthSuccess(res.user);
          onClose();
          return;
        }
        if (res.url) {
          // Browser is redirecting to Google OAuth
          return;
        }
      } else {
        if (res.externalUrl) {
          setOauthExternalUrl(res.externalUrl);
        }
        setErrorMessage(res.error || 'Failed to initialize Google Sign-In.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to connect to Google service.');
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFormState();

    if (activeTab === 'recovery') {
      if (password.length < 6) {
        setErrorMessage('New password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match. Please re-enter.');
        return;
      }
      setLoading(true);
      sounds.playClick();
      try {
        const res = await updateAccountPassword(password);
        if (res.success) {
          sounds.playWin();
          setSuccessNotice('Password updated! You are signed in.');
          setPassword('');
          setConfirmPassword('');
          setTimeout(() => onClose(), 800);
        } else {
          setErrorMessage(res.error || 'Unable to update password.');
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Network error. Please try again.');
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Please provide a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    if (activeTab === 'signup') {
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match. Please re-enter.');
        return;
      }
      if (!agreeTerms) {
        setErrorMessage('You must confirm you are 18+ and accept the Terms of Service.');
        return;
      }
    }

    setLoading(true);
    sounds.playClick();

    try {
      if (activeTab === 'signup') {
        const res = await signUpWithEmailPassword(cleanEmail, password);
        if (res.success) {
          sounds.playWin();
          if (res.user) {
            onAuthSuccess(res.user);
            setSuccessNotice(res.message || 'Account created successfully!');
            setTimeout(() => onClose(), 600);
          } else {
            if (res.needsConfirmation) setNeedsConfirmation(true);
            setSuccessNotice(res.message || 'Verification link sent to your email.');
          }
        } else {
          setErrorMessage(res.error || 'Sign up could not be completed.');
        }
      } else {
        const res = await signInWithEmailPassword(cleanEmail, password);
        if (res.success && res.user) {
          sounds.playWin();
          onAuthSuccess(res.user);
          onClose();
        } else {
          if (res.needsConfirmation) setNeedsConfirmation(true);
          setErrorMessage(res.error || 'Invalid email or password.');
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanEmail = email.trim();
    const cleanOtp = otpCode.trim();
    if (!cleanEmail || !cleanOtp) {
      setErrorMessage('Enter both your email and the verification code from your inbox.');
      return;
    }
    setLoading(true);
    setErrorMessage('');
    sounds.playClick();
    try {
      const res = await verifyEmailOtpCode(cleanEmail, cleanOtp);
      if (res.success && res.user) {
        sounds.playWin();
        onAuthSuccess(res.user);
        onClose();
      } else {
        setErrorMessage(res.error || 'Invalid or expired verification code.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to verify code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Enter your registered email address first.');
      return;
    }
    setLoading(true);
    setErrorMessage('');
    setSuccessNotice('');
    sounds.playClick();
    try {
      const res = await resendSignupConfirmation(cleanEmail);
      if (res.success) {
        setSuccessNotice(res.message || 'Confirmation email resent.');
      } else {
        setErrorMessage(res.error || 'Failed to resend confirmation email.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to resend confirmation email.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Enter your email address above first so we can send a reset link.');
      return;
    }
    setLoading(true);
    setErrorMessage('');
    setSuccessNotice('');
    sounds.playClick();
    try {
      const res = await sendPasswordResetEmail(cleanEmail);
      if (res.success) {
        setSuccessNotice(res.message || 'Password reset link sent to your email.');
      } else {
        setErrorMessage(res.error || 'Unable to send password reset email.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm rounded-2xl bg-white border-2 border-slate-200/90 dark:bg-[#1c385c] dark:border-[#2c5484] shadow-2xl overflow-hidden text-slate-900 dark:text-white flex flex-col">
        {/* Top Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-200 dark:border-[#2c5484] flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#0066cc] via-[#00a3ff] to-[#00e5ff] text-white font-black text-xs flex items-center justify-center tracking-tighter shadow-md">
                <span className="italic text-sm">5X</span>
              </div>
              <span className="font-black text-sm tracking-tight text-slate-900 dark:text-white uppercase flex items-center gap-1.5">
                <span>5XBET</span>
                <span className="text-[10px] text-emerald-600 dark:text-[#8bc53f] font-extrabold tracking-widest">ROYALE</span>
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
              {activeTab === 'recovery'
                ? 'Set New Password'
                : activeTab === 'signin'
                ? 'Member Login'
                : 'Player Registration'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              {activeTab === 'recovery'
                ? 'Choose a new password for your 5XBET account.'
                : activeTab === 'signin'
                ? 'Sign in to access your wallet & live bet slips.'
                : 'Register now to claim ₹100 instant balance.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#254a75] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Prompt Notice if action required login */}
        {promptNotice && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-blue-50 dark:bg-[#142844] border border-blue-200 dark:border-[#00a3ff]/60 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 shadow-xs">
            <ShieldCheck className="w-4 h-4 text-[#0066cc] dark:text-[#00e5ff] shrink-0 mt-0.5" />
            <div className="leading-snug">
              <span className="font-bold text-[#0066cc] dark:text-[#00e5ff]">Authentication Required: </span>
              <span>{promptNotice}</span>
            </div>
          </div>
        )}

        {/* Tab Switcher (hidden during password recovery) */}
        {activeTab !== 'recovery' && (
          <div className="px-6 pt-4">
            <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-[#142844] border border-slate-200 dark:border-[#254a75] rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => handleTabChange('signin')}
                className={`py-2 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'signin'
                    ? 'bg-[#1c78bc] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('signup')}
                className={`py-2 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'signup'
                    ? 'bg-[#8bc53f] text-slate-950 font-black shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Registration
              </button>
            </div>
          </div>
        )}

        {/* Form Body */}
        <div className="p-6 space-y-4">
          {activeTab !== 'recovery' && (
            <>
              {/* Google OAuth Option */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full h-11 px-4 rounded-xl border border-slate-300 dark:border-[#2c5484] bg-slate-50 hover:bg-slate-100 dark:bg-[#142844] dark:hover:bg-[#204066] text-slate-800 dark:text-white font-bold text-xs flex items-center justify-center gap-3 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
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
                <span>Continue with Google</span>
              </button>

              {oauthExternalUrl && (
                <a
                  href={oauthExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-10 px-4 rounded-xl bg-[#1c78bc] hover:bg-[#208ad8] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Google Sign-In Window</span>
                </a>
              )}

              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-slate-200 dark:border-[#254a75]" />
                <span className="absolute bg-white dark:bg-[#1c385c] px-3 text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                  or with email
                </span>
              </div>
            </>
          )}

          {/* Feedback Alerts */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-500/50 text-rose-700 dark:text-rose-300 text-xs flex flex-col gap-2 leading-relaxed">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
              {needsConfirmation && (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={loading}
                  className="self-start ml-6 text-[11px] font-bold text-[#0066cc] dark:text-[#23a8ff] underline hover:opacity-80 cursor-pointer disabled:opacity-50"
                >
                  Resend confirmation email
                </button>
              )}
            </div>
          )}

          {successNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500/50 text-emerald-700 dark:text-emerald-300 text-xs flex flex-col gap-2.5 leading-relaxed">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{successNotice}</span>
              </div>
              {needsConfirmation && (
                <div className="ml-6 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="6-digit code (optional)"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-[#0e2038] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 w-40 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={loading || !otpCode.trim()}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      Verify
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <button
                      type="button"
                      onClick={handleResendConfirmation}
                      disabled={loading}
                      className="font-bold text-emerald-800 dark:text-emerald-200 underline hover:opacity-80 cursor-pointer disabled:opacity-50"
                    >
                      Resend email
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabChange('signin')}
                      className="font-bold text-[#0066cc] dark:text-[#23a8ff] underline hover:opacity-80 cursor-pointer"
                    >
                      Already confirmed? Switch to Log In
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Email Field (hidden in recovery mode) */}
            {activeTab !== 'recovery' && (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">Email Address</label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type="email"
                    required
                    placeholder="player@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 dark:border-[#254a75] bg-slate-50 dark:bg-[#142844] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-[#00c8ff] transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Password Field */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                  {activeTab === 'recovery' ? 'New Password' : 'Password'}
                </label>
                {activeTab === 'signin' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={loading}
                    className="text-[11px] text-[#0066cc] dark:text-[#23a8ff] hover:underline cursor-pointer font-medium disabled:opacity-50"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative flex items-center">
                <Lock className="absolute left-3 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 pl-9 pr-10 rounded-xl border border-slate-300 dark:border-[#1c406d] bg-slate-50 dark:bg-[#0b192c] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:border-[#0099ff] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password (Signup & Recovery) */}
            {(activeTab === 'signup' || activeTab === 'recovery') && (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Confirm Password</label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-10 pl-9 pr-10 rounded-xl border border-slate-300 dark:border-[#1c406d] bg-slate-50 dark:bg-[#0b192c] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:border-[#0099ff] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Terms Checkbox (Signup only) */}
            {activeTab === 'signup' && (
              <label className="flex items-start gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 dark:border-[#1c406d] bg-slate-50 dark:bg-[#0b192c] text-[#0099ff] focus:ring-0"
                />
                <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                  I certify that I am 18+ years of age and accept the platform rules & terms.
                </span>
              </label>
            )}

            {/* Submit Button: 1xBet Lime Green */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] active:scale-[0.99] text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span>Please wait...</span>
              ) : activeTab === 'recovery' ? (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </>
              ) : activeTab === 'signin' ? (
                <>
                  <span>Log In to Account</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>Register & Claim ₹100 Bonus</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Trust footer */}
          <div className="pt-2 flex items-center justify-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0066cc] dark:text-[#23a8ff]" />
            <span>256-Bit SSL Encrypted</span>
            <span>·</span>
            <span>Instant UPI Withdrawals</span>
          </div>
        </div>
      </div>
    </div>
  );
};

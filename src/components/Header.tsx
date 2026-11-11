import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  RefreshCw,
  Plus,
  ArrowDownToLine,
  User,
  LogIn,
  UserPlus,
  LogOut,
  ShieldCheck,
  Flame,
  Clock,
  Sun,
  Moon,
} from 'lucide-react';
import { sounds } from '../utils/audio';
import { AppUserProfile } from '../lib/supabase';

interface HeaderProps {
  balance: number;
  vipLevel?: number;
  user: AppUserProfile | null;
  activeNavTab: 'home' | 'activity' | 'promotion' | 'account';
  onChangeNavTab: (tab: 'home' | 'activity' | 'promotion' | 'account') => void;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onLogout: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  balance,
  vipLevel = 1,
  user,
  activeNavTab,
  onChangeNavTab,
  onOpenAuth,
  onLogout,
  onOpenDeposit,
  onOpenWithdraw,
}) => {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('5xbet_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light'; // Default to light theme per request
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      localStorage.setItem('5xbet_theme', theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    sounds.playClick();
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sounds.setEnabled(next);
    if (next) sounds.playClick();
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    sounds.playClick();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const mainSubNav = [
    { id: 'top', label: 'TOP-EVENTS', icon: Flame, isSpecial: true },
    { id: 'home', label: 'WINGO 1M LIVE', isRoute: true },
    { id: 'activity', label: '5XGAMES & SLOTS', isRoute: true },
    { id: 'promotion', label: 'VIP PROMOTIONS', isRoute: true },
    { id: 'account', label: 'ACCOUNT & WALLET', isRoute: true },
  ];

  return (
    <header className="sticky top-0 z-30 flex flex-col bg-[#152c4a] text-white border-b border-[#234b7a] shadow-lg select-none">
      {/* 1. TOP PRIMARY APP BAR (5XBET Lighter Sports Slate Header) */}
      <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* 5XBET Brand Logo & Shield Emblem */}
        <div className="flex items-center gap-2 sm:gap-6">
          <button
            type="button"
            onClick={() => onChangeNavTab('home')}
            className="flex items-center gap-2 text-left cursor-pointer group"
          >
            {/* Custom 5XBET Emblem Badge */}
            <div className="relative flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 36 36"
                className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_0_10px_rgba(0,163,255,0.45)]"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Angled geometric sports shield */}
                <polygon
                  points="18,2 34,8 34,28 18,34 2,28 2,8"
                  fill="url(#logo-grad-5x)"
                  stroke="#00c8ff"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <polygon
                  points="18,5 31,10 31,26 18,31 5,26 5,10"
                  fill="#102542"
                />
                {/* 5 digit */}
                <text
                  x="13"
                  y="24"
                  fill="#ffffff"
                  fontSize="18"
                  fontWeight="900"
                  fontStyle="italic"
                  fontFamily="'Plus Jakarta Sans', sans-serif"
                  textAnchor="middle"
                >
                  5
                </text>
                {/* X letter */}
                <text
                  x="24"
                  y="24"
                  fill="#00e5ff"
                  fontSize="14"
                  fontWeight="900"
                  fontStyle="italic"
                  fontFamily="'Plus Jakarta Sans', sans-serif"
                  textAnchor="middle"
                >
                  X
                </text>
                <defs>
                  <linearGradient id="logo-grad-5x" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0066cc" />
                    <stop offset="50%" stopColor="#00a3ff" />
                    <stop offset="100%" stopColor="#00e5ff" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Typography */}
            <div className="flex flex-col leading-none">
              <div className="flex items-baseline tracking-tighter">
                <span className="text-xl sm:text-2xl font-black italic tracking-tighter text-[#00a3ff] drop-shadow-[0_0_12px_rgba(0,163,255,0.6)]">
                  5X
                </span>
                <span className="text-xl sm:text-2xl font-black italic tracking-tight text-white ml-0.5">
                  BET
                </span>
              </div>
              <span className="hidden sm:inline-block text-[9px] tracking-widest font-extrabold text-[#8bc53f] uppercase -mt-0.5">
                ROYALE ARENA
              </span>
            </div>
          </button>
        </div>

        {/* Right Section: Balance, Deposit, Register, Log In */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Live Wallet Balance Pill */}
          <div className="flex items-center bg-[#19365c] border border-[#2b588e] rounded-lg px-2.5 sm:px-3 py-1 sm:py-1.5 shadow-inner">
            <span className="text-[11px] sm:text-xs text-[#00c8ff] font-bold mr-1">₹</span>
            <span className="text-xs sm:text-sm font-black font-mono text-white tracking-tight tabular-nums">
              {balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh balance"
              className="text-[#7da9df] hover:text-[#00c8ff] ml-1.5 sm:ml-2 transition-transform cursor-pointer p-0.5"
            >
              <RefreshCw className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${isRefreshing ? 'animate-spin text-[#00c8ff]' : ''}`} />
            </button>
          </div>

          {/* 5XBET High-Conversion Lime Green DEPOSIT Button */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onOpenDeposit();
            }}
            className="h-8 sm:h-9 px-3 sm:px-4 rounded-lg bg-[#8bc53f] hover:bg-[#9de340] active:scale-95 text-[#0a1829] text-xs font-black tracking-wider uppercase flex items-center gap-1 sm:gap-1.5 shadow-[0_2px_10px_rgba(139,197,63,0.4)] transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3] shrink-0" />
            <span>Deposit</span>
          </button>

          {/* Withdraw Shortcut (Desktop) */}
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onOpenWithdraw();
            }}
            title="Withdraw Funds"
            className="hidden sm:flex h-8 sm:h-9 px-3 rounded-lg bg-[#1e4473] hover:bg-[#255590] text-white text-xs font-bold border border-[#3169ab] items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <ArrowDownToLine className="w-3.5 h-3.5 text-[#00c8ff]" />
            <span>Withdraw</span>
          </button>

          <div className="h-5 w-px bg-[#264f80] mx-0.5 hidden sm:block" />

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-lg bg-[#19365c] hover:bg-[#224879] text-[#8db6ec] border border-[#2b588e] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#9dc4f7]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          {/* Theme Toggle (Light ☀️ / Dark 🌙) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            className="h-8 px-2 sm:px-2.5 rounded-lg bg-[#19365c] hover:bg-[#224879] text-[#8db6ec] hover:text-[#00c8ff] border border-[#2b588e] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 text-xs font-bold"
          >
            {theme === 'light' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300 animate-spin-slow" />
                <span className="hidden xl:inline text-[11px] text-amber-200">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-cyan-300" />
                <span className="hidden xl:inline text-[11px] text-cyan-200">Dark</span>
              </>
            )}
          </button>

          {/* User Profile or BOTH "LOG IN" and "REGISTRATION" */}
          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2 pl-0.5">
              <button
                type="button"
                onClick={() => onChangeNavTab('account')}
                className="flex items-center gap-1.5 sm:gap-2 p-1 rounded-lg hover:bg-[#1e4473] transition-colors cursor-pointer text-left group"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#224a7c] text-[#00c8ff] flex items-center justify-center font-black text-xs border border-[#366eae] overflow-hidden shadow-xs">
                  {user.avatar ? (
                    <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : user.name ? (
                    user.name[0].toUpperCase()
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                </div>
                <div className="hidden lg:flex flex-col text-xs leading-tight">
                  <div className="font-bold text-white group-hover:text-[#00c8ff] flex items-center gap-1">
                    <span>{user.name}</span>
                    <ShieldCheck className="w-3 h-3 text-[#8bc53f] shrink-0" />
                  </div>
                  <div className="text-[10px] text-[#8db6ec] font-mono">
                    VIP {vipLevel} · #{user.uid}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                className="hidden md:flex w-8 h-8 rounded-lg text-[#8db6ec] hover:text-rose-400 hover:bg-rose-950/40 items-center justify-center transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Log In Button (Royal Sports Blue - Prominently Displayed on Both Mobile & Desktop) */}
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#1c78bc] hover:bg-[#208ad8] text-white text-xs font-black tracking-wider uppercase transition-all shadow-md cursor-pointer flex items-center gap-1 shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Log In</span>
              </button>

              {/* Registration Button (High-Conversion Lime Green) */}
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#8bc53f] hover:bg-[#9de340] text-[#0a1829] text-xs font-black tracking-wider uppercase transition-all shadow-md cursor-pointer flex items-center gap-1 shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                <span>Registration</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. SUB-NAVIGATION BAR (5XBET Lighter Slate Sports Ribbon) */}
      <div className="hidden md:block bg-[#1a375c] border-t border-[#265184] text-xs font-bold text-[#b8d4f6]">
        <div className="max-w-7xl mx-auto px-6 h-9 flex items-center justify-between">
          <div className="flex items-center gap-1">
            {mainSubNav.map((item) => {
              const isActive = activeNavTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    if (item.isRoute) onChangeNavTab(item.id as any);
                  }}
                  className={`px-3 py-1 rounded-sm text-xs font-bold tracking-tight transition-colors cursor-pointer flex items-center gap-1.5 ${
                    item.isSpecial
                      ? 'bg-[#1875bb] text-white shadow-xs'
                      : isActive
                      ? 'bg-[#234d80] text-white border-b-2 border-[#00c8ff]'
                      : 'hover:text-white hover:bg-[#204471]'
                  }`}
                >
                  {item.icon && <item.icon className="w-3.5 h-3.5 text-amber-300" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono text-[#8db6ec]">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#00c8ff]" />
              <span>5XBET ENGINE ONLINE</span>
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#8bc53f] animate-pulse" />
            <span className="font-bold text-white">₹ INR</span>
          </div>
        </div>
      </div>
    </header>
  );
};

import React, { useState } from 'react';
import { Volume2, VolumeX, RefreshCw, Plus, ArrowDownToLine, User, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { sounds } from '../utils/audio';
import { AppUserProfile } from '../lib/supabase';

interface HeaderProps {
  balance: number;
  vipLevel?: number;
  user: AppUserProfile | null;
  activeNavTab: 'home' | 'activity' | 'promotion' | 'account';
  onChangeNavTab: (tab: 'home' | 'activity' | 'promotion' | 'account') => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onResetBalance: () => void;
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

  const navItems: { id: 'home' | 'activity' | 'promotion' | 'account'; label: string }[] = [
    { id: 'home', label: 'Game' },
    { id: 'activity', label: 'Activity' },
    { id: 'promotion', label: 'Promotion' },
    { id: 'account', label: 'Account' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#F8F7F4]/90 backdrop-blur-md border-b border-stone-200/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand & Desktop Nav Links */}
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={() => onChangeNavTab('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-stone-900 text-amber-400 font-black text-sm flex items-center justify-center tracking-tighter shadow-xs group-hover:bg-stone-800 transition-colors">
              W
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base tracking-tight text-stone-900 leading-none">
                WinGo Royale
              </div>
              <div className="text-[10px] text-stone-500 font-medium tracking-wide uppercase mt-0.5">
                Prediction Platform
              </div>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = activeNavTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onChangeNavTab(item.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-stone-900 text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-950 hover:bg-stone-200/60'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Section: Balance, Actions, User */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Wallet Balance Display */}
          <div className="flex items-center bg-white border border-stone-200/90 rounded-lg px-3 py-1.5 shadow-2xs">
            <span className="text-xs text-stone-400 font-medium mr-1.5">₹</span>
            <span className="text-sm font-bold font-mono text-stone-900 tracking-tight tabular-nums">
              {balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh balance"
              className="text-stone-400 hover:text-stone-700 ml-2 transition-transform cursor-pointer p-0.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-stone-800' : ''}`} />
            </button>
          </div>

          {/* Wallet Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onOpenDeposit();
              }}
              className="h-9 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Deposit</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                onOpenWithdraw();
              }}
              className="h-9 px-3 rounded-lg bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold border border-stone-200/90 flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5 text-stone-500" />
              <span className="hidden sm:inline">Withdraw</span>
            </button>
          </div>

          <div className="h-4 w-px bg-stone-200 mx-0.5 hidden sm:block" />

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="w-9 h-9 rounded-lg bg-white hover:bg-stone-100 text-stone-600 border border-stone-200/90 flex items-center justify-center transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-stone-700" />
            ) : (
              <VolumeX className="w-4 h-4 text-stone-400" />
            )}
          </button>

          {/* User Profile / Auth Action */}
          {user ? (
            <div className="flex items-center gap-2 pl-1">
              <button
                type="button"
                onClick={() => onChangeNavTab('account')}
                className="flex items-center gap-2 p-1 rounded-lg hover:bg-stone-200/60 transition-colors cursor-pointer text-left group"
              >
                <div className="w-8 h-8 rounded-full bg-stone-200 text-stone-700 flex items-center justify-center font-bold text-xs border border-stone-300 overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    user.name ? user.name[0].toUpperCase() : <User className="w-4 h-4" />
                  )}
                </div>
                <div className="hidden lg:flex flex-col text-xs leading-tight">
                  <div className="font-semibold text-stone-900 group-hover:text-stone-950 flex items-center gap-1">
                    <span>{user.name}</span>
                    {!user.isDemo && <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />}
                  </div>
                  <div className="text-[11px] text-stone-500">
                    VIP {vipLevel}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                className="w-8 h-8 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-9 px-3 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

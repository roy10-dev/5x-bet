import React, { useState } from 'react';
import { Volume2, VolumeX, RefreshCw, Plus, ArrowDownToLine, Wifi, ShieldCheck, User } from 'lucide-react';
import { sounds } from '../utils/audio';

interface HeaderProps {
  balance: number;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onResetBalance: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  balance,
  onOpenDeposit,
  onOpenWithdraw,
  onResetBalance,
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
    setTimeout(() => setIsRefreshing(false), 600);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#0d131f]/95 backdrop-blur-md border-b border-slate-800/80 px-3 py-2.5 shadow-lg">
      <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
        {/* User Profile Info */}
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 p-[2px] shadow-md">
              <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center overflow-hidden">
                <User className="w-5 h-5 text-amber-300" />
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 bg-amber-500 text-[9px] font-black text-slate-950 px-1 py-0.2 rounded-full border border-slate-900 leading-none">
              VIP1
            </span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-xs tracking-wide text-slate-200">
                MEMBER71XJ
              </span>
              <span className="flex items-center text-[10px] text-emerald-400 font-mono bg-emerald-950/60 border border-emerald-800/40 px-1.5 py-0.5 rounded-full">
                <Wifi className="w-2.5 h-2.5 mr-0.5 animate-pulse" />
                Live
              </span>
            </div>
            <div className="flex items-center text-[10px] text-slate-400 gap-1">
              <span>UID: 4728097</span>
              <span className="text-slate-600">•</span>
              <button
                type="button"
                onClick={onResetBalance}
                title="Reset dummy ₹5,000 balance"
                className="text-amber-400/90 hover:text-amber-300 underline underline-offset-2 transition-colors cursor-pointer text-[10px]"
              >
                Reset ₹5k
              </button>
            </div>
          </div>
        </div>

        {/* Audio Toggle & Balance Display with Quick Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="p-2 rounded-lg bg-slate-800/60 hover:bg-slate-700/80 text-slate-300 hover:text-white transition-all cursor-pointer border border-slate-700/50"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {/* Wallet Balance Capsule */}
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1.5 bg-gradient-to-r from-slate-900 to-slate-800/90 border border-amber-500/30 px-2.5 py-1 rounded-xl shadow-inner">
              <span className="text-[11px] text-amber-400 font-medium">₹</span>
              <span className="text-sm font-bold text-amber-200 tracking-tight font-mono">
                {balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <button
                type="button"
                onClick={handleRefresh}
                aria-label="Refresh wallet balance"
                className="text-slate-400 hover:text-amber-300 ml-0.5 transition-transform cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
              </button>
            </div>

            {/* Quick Deposit / Withdraw Buttons */}
            <div className="flex items-center gap-1.5 mt-1">
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onOpenDeposit();
                }}
                className="flex items-center gap-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-sm hover:shadow-emerald-500/20 transition-all cursor-pointer border border-emerald-400/30"
              >
                <Plus className="w-3 h-3" />
                Deposit
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  onOpenWithdraw();
                }}
                className="flex items-center gap-1 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow-sm hover:shadow-rose-500/20 transition-all cursor-pointer border border-rose-400/30"
              >
                <ArrowDownToLine className="w-2.5 h-2.5" />
                Withdraw
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

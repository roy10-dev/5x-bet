import React, { useState } from 'react';
import { X, CheckCircle, CreditCard, Smartphone, Zap, AlertCircle, FlaskConical } from 'lucide-react';
import { sounds } from '../utils/audio';
import { MAX_DEPOSIT_INR, MIN_DEPOSIT_INR, validateDepositAmount } from '../utils/ledger';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDepositSuccess: (amount: number, method: string) => void;
  defaultDemoMode?: boolean;
}

export const DepositModal: React.FC<DepositModalProps> = ({
  isOpen,
  onClose,
  onDepositSuccess,
  defaultDemoMode = false,
}) => {
  const [tab, setTab] = useState<'upi' | 'razorpay' | 'card'>('upi');
  const [customAmount, setCustomAmount] = useState<string>('500');
  const [isDemoDepositMode, setIsDemoDepositMode] = useState<boolean>(defaultDemoMode);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [upiId, setUpiId] = useState<string>('player@okhdfcbank');

  // Card fields
  const [cardNumber, setCardNumber] = useState<string>('4532 •••• •••• 9924');
  const [cardExpiry, setCardExpiry] = useState<string>('08/29');
  const [cardCvv, setCardCvv] = useState<string>('821');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const presets = [100, 300, 500, 1000, 2000, 5000];
  const validation = validateDepositAmount(customAmount, isDemoDepositMode);

  const handlePresetSelect = (val: number) => {
    sounds.playClick();
    setCustomAmount(val.toString());
    setErrorMessage(null);
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    setCustomAmount(val);
    const nextCheck = validateDepositAmount(val, isDemoDepositMode);
    setErrorMessage(val.length > 0 && !nextCheck.valid ? nextCheck.error : null);
  };

  const handleToggleDemoMode = () => {
    sounds.playClick();
    const nextMode = !isDemoDepositMode;
    setIsDemoDepositMode(nextMode);
    const nextCheck = validateDepositAmount(customAmount, nextMode);
    setErrorMessage(customAmount.length > 0 && !nextCheck.valid ? nextCheck.error : null);
  };

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateDepositAmount(customAmount, isDemoDepositMode);
    if (!check.valid) {
      setErrorMessage(check.error || 'Please enter a valid deposit amount.');
      return;
    }

    setErrorMessage(null);
    setIsProcessing(true);
    sounds.playClick();

    setTimeout(() => {
      setIsProcessing(false);
      let methodLabel = `UPI Instant (${upiId})`;
      if (tab === 'razorpay') methodLabel = 'Razorpay Gateway';
      else if (tab === 'card') methodLabel = 'Card / Netbanking';
      if (isDemoDepositMode) {
        methodLabel = `${methodLabel} [Demo Deposit Mode]`;
      }

      sounds.playWin();
      onDepositSuccess(check.amount, methodLabel);
      setSuccessNotice(`₹${check.amount.toLocaleString('en-IN')} added to your wallet!`);
      setTimeout(() => {
        setSuccessNotice(null);
        onClose();
      }, 1200);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white border-2 border-slate-200/90 dark:bg-[#10243e] dark:border-[#1c406d] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#1c406d]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#8bc53f] text-slate-950 flex items-center justify-center font-black text-xs shadow-xs">
              ₹
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <span>Deposit Funds</span>
                {isDemoDepositMode && (
                  <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-500/40">
                    Demo Deposit Mode
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isDemoDepositMode
                  ? 'Sandbox test credits · Instant demo crediting active'
                  : `Limit: ₹${MIN_DEPOSIT_INR.toLocaleString('en-IN')} min – ₹${MAX_DEPOSIT_INR.toLocaleString('en-IN')} max`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            aria-label="Close deposit modal"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#15325b] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {successNotice ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-2">
            <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-md">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="text-lg font-black text-slate-900 dark:text-white">{successNotice}</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isDemoDepositMode
                ? 'Demo Deposit Mode balance updated.'
                : 'Balance updated & ready for betting.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleDeposit} className="space-y-4">
            {/* Demo Deposit Mode Guard Toggle */}
            <div
              className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                isDemoDepositMode
                  ? 'bg-amber-50 border-amber-300 dark:bg-amber-950/40 dark:border-amber-500/50'
                  : 'bg-slate-50 border-slate-200 dark:bg-[#0b192c] dark:border-[#1c406d]'
              }`}
            >
              <div className="flex items-start gap-2 text-xs min-w-0">
                <FlaskConical
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isDemoDepositMode ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-100">Demo Deposit Mode</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {isDemoDepositMode
                      ? 'Instant sandbox crediting enabled (bypasses ₹1,00,000 limit).'
                      : 'Enforces ₹100 min – ₹1,00,000 max per deposit.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isDemoDepositMode}
                aria-label="Toggle Demo Deposit Mode"
                onClick={handleToggleDemoMode}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  isDemoDepositMode ? 'bg-amber-500' : 'bg-slate-300 dark:bg-[#1c406d]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    isDemoDepositMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Amount Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Select Amount (₹ INR)
                </label>
                {!isDemoDepositMode && (
                  <span className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                    ₹100 – ₹1,00,000
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2.5">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handlePresetSelect(val)}
                    className={`py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                      validation.amount === val && validation.valid
                        ? 'bg-[#0099ff] text-white shadow-md shadow-blue-500/30 border border-[#0099ff]'
                        : 'bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border border-slate-200 dark:bg-[#15325b] dark:text-slate-300 dark:hover:text-white dark:hover:bg-[#1c406d] dark:border-[#1c406d]'
                    }`}
                  >
                    ₹{val.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              <div
                className={`flex items-center rounded-xl bg-slate-50 border dark:bg-[#0b192c] overflow-hidden ${
                  errorMessage
                    ? 'border-rose-500 dark:border-rose-500'
                    : 'border-slate-300 dark:border-[#1c406d] focus-within:border-[#0099ff]'
                }`}
              >
                <span className="px-3.5 py-2 text-slate-500 dark:text-slate-400 font-bold text-xs border-r border-slate-200 dark:border-[#1c406d] bg-slate-100 dark:bg-[#15325b]/50">
                  ₹
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Deposit amount"
                  value={customAmount}
                  onChange={handleCustomChange}
                  placeholder={isDemoDepositMode ? 'Enter test deposit amount' : '₹100 – ₹1,00,000'}
                  className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono font-bold text-sm bg-transparent focus:outline-hidden"
                />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-2 flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                Payment Channel
              </label>
              <div className="grid grid-cols-3 p-1 rounded-xl bg-slate-100 border border-slate-200 dark:bg-[#0b192c] dark:border-[#1c406d] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTab('upi')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    tab === 'upi'
                      ? 'bg-[#0099ff] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Instant UPI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('razorpay')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    tab === 'razorpay'
                      ? 'bg-[#0099ff] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Razorpay</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('card')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    tab === 'card'
                      ? 'bg-[#0099ff] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Card / Net</span>
                </button>
              </div>
            </div>

            {/* UPI View */}
            {tab === 'upi' && (
              <div className="space-y-2 bg-slate-50 dark:bg-[#0b192c] p-3 rounded-xl border border-slate-200 dark:border-[#1c406d]">
                <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-semibold">VPA / UPI Handle</span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-100 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-500/40">
                    GPay / PhonePe / Paytm
                  </span>
                </div>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="username@bank"
                  className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-lg border border-slate-300 dark:border-[#1c406d] bg-white dark:bg-[#15325b] focus:outline-hidden focus:border-[#0099ff]"
                />
              </div>
            )}

            {/* Razorpay View */}
            {tab === 'razorpay' && (
              <div className="space-y-2 bg-slate-50 dark:bg-[#0b192c] p-3 rounded-xl border border-slate-200 dark:border-[#1c406d] text-xs">
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span className="font-bold">Razorpay Test Gateway</span>
                  <span className="text-[10px] text-blue-700 dark:text-cyan-300 font-mono bg-blue-50 dark:bg-[#15325b] px-2 py-0.5 rounded border border-blue-200 dark:border-[#1c406d]">
                    Key: rzp_test_***
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isDemoDepositMode
                    ? 'Demo Deposit Mode active. Simulated credits update your balance immediately.'
                    : 'Validated deposit limits apply (₹100 – ₹1,00,000 per transaction).'}
                </p>
              </div>
            )}

            {/* Card View */}
            {tab === 'card' && (
              <div className="space-y-2.5 bg-slate-50 dark:bg-[#0b192c] p-3 rounded-xl border border-slate-200 dark:border-[#1c406d]">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Card Number
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-lg border border-slate-300 dark:border-[#1c406d] bg-white dark:bg-[#15325b] focus:outline-hidden focus:border-[#0099ff]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Expiry Date
                    </label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-lg border border-slate-300 dark:border-[#1c406d] bg-white dark:bg-[#15325b] focus:outline-hidden focus:border-[#0099ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      CVV Code
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-lg border border-slate-300 dark:border-[#1c406d] bg-white dark:bg-[#15325b] focus:outline-hidden focus:border-[#0099ff]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Action Button */}
            <button
              type="submit"
              disabled={isProcessing || !validation.valid}
              className="w-full h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] active:scale-[0.99] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              {isProcessing
                ? 'Processing Transaction...'
                : !validation.valid
                ? 'Enter Valid Deposit Amount'
                : isDemoDepositMode
                ? `Credit ₹${validation.amount.toLocaleString('en-IN')} (Demo Mode)`
                : `Deposit ₹${validation.amount.toLocaleString('en-IN')} Now`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

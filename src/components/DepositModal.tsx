import React, { useState } from 'react';
import { X, CheckCircle, CreditCard, Smartphone, ShieldCheck, Zap, QrCode } from 'lucide-react';
import { sounds } from '../utils/audio';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDepositSuccess: (amount: number, method: string) => void;
}

export const DepositModal: React.FC<DepositModalProps> = ({
  isOpen,
  onClose,
  onDepositSuccess,
}) => {
  const [tab, setTab] = useState<'upi' | 'razorpay' | 'card'>('upi');
  const [amount, setAmount] = useState<number>(500);
  const [customAmount, setCustomAmount] = useState<string>('500');
  const [upiId, setUpiId] = useState<string>('player@okhdfcbank');

  // Card fields
  const [cardNumber, setCardNumber] = useState<string>('4532 •••• •••• 9924');
  const [cardHolder, setCardHolder] = useState<string>('5XBET VIP MEMBER');
  const [cardExpiry, setCardExpiry] = useState<string>('08/29');
  const [cardCvv, setCardCvv] = useState<string>('821');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const presets = [100, 300, 500, 1000, 2000, 5000];

  const handlePresetSelect = (val: number) => {
    sounds.playClick();
    setAmount(val);
    setCustomAmount(val.toString());
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    setCustomAmount(val);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed)) {
      setAmount(parsed);
    }
  };

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    setIsProcessing(true);
    sounds.playClick();

    setTimeout(() => {
      setIsProcessing(false);
      let methodLabel = `UPI Instant (${upiId})`;
      if (tab === 'razorpay') methodLabel = 'Razorpay Gateway';
      else if (tab === 'card') methodLabel = 'Card / Netbanking';

      sounds.playWin();
      onDepositSuccess(amount, methodLabel);
      setSuccessNotice(`₹${amount.toLocaleString()} added to your wallet!`);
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
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Deposit Funds</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Instant credit · 0% transaction fee</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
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
            <p className="text-xs text-slate-500 dark:text-slate-400">Balance updated & ready for betting.</p>
          </div>
        ) : (
          <form onSubmit={handleDeposit} className="space-y-4">
            {/* Amount Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                Select Amount (₹ INR)
              </label>
              <div className="grid grid-cols-3 gap-2 mb-2.5">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handlePresetSelect(val)}
                    className={`py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                      amount === val
                        ? 'bg-[#0099ff] text-white shadow-md shadow-blue-500/30 border border-[#0099ff]'
                        : 'bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border border-slate-200 dark:bg-[#15325b] dark:text-slate-300 dark:hover:text-white dark:hover:bg-[#1c406d] dark:border-[#1c406d]'
                    }`}
                  >
                    ₹{val.toLocaleString()}
                  </button>
                ))}
              </div>

              <div className="flex items-center rounded-xl bg-slate-50 border border-slate-300 dark:bg-[#0b192c] dark:border-[#1c406d] focus-within:border-[#0099ff] overflow-hidden">
                <span className="px-3.5 py-2 text-slate-500 dark:text-slate-400 font-bold text-xs border-r border-slate-200 dark:border-[#1c406d] bg-slate-100 dark:bg-[#15325b]/50">
                  ₹
                </span>
                <input
                  type="text"
                  value={customAmount}
                  onChange={handleCustomChange}
                  placeholder="Enter custom amount"
                  className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono font-bold text-sm bg-transparent focus:outline-hidden"
                />
              </div>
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
                  Sandbox active. No webhook secret required for testing; transactions credit your balance immediately.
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

            {/* 1xBet Action Button */}
            <button
              type="submit"
              disabled={isProcessing || amount <= 0}
              className="w-full h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] active:scale-[0.99] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              {isProcessing ? 'Processing Transaction...' : `Deposit ₹${amount.toLocaleString()} Now`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

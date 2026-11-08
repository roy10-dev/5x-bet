import React, { useState } from 'react';
import { X, CheckCircle, CreditCard, Smartphone } from 'lucide-react';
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
  const [tab, setTab] = useState<'upi' | 'card'>('upi');
  const [amount, setAmount] = useState<number>(1000);
  const [customAmount, setCustomAmount] = useState<string>('1000');
  const [upiId, setUpiId] = useState<string>('player@okhdfcbank');

  // Card fields
  const [cardNumber, setCardNumber] = useState<string>('4532 •••• •••• 9924');
  const [cardHolder, setCardHolder] = useState<string>('VIP MEMBER');
  const [cardExpiry, setCardExpiry] = useState<string>('08/29');
  const [cardCvv, setCardCvv] = useState<string>('821');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const presets = [100, 500, 1000, 2000, 5000, 10000];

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
      const methodLabel = tab === 'upi' ? `UPI (${upiId})` : 'Card Payment';
      sounds.playWin();
      onDepositSuccess(amount, methodLabel);
      setSuccessNotice(`₹${amount.toLocaleString()} added to wallet`);
      setTimeout(() => {
        setSuccessNotice(null);
        onClose();
      }, 1000);
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-2xl p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="font-bold text-stone-900 text-base">Deposit Funds</h3>
            <p className="text-xs text-stone-500">Select payment channel and amount</p>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="w-8 h-8 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {successNotice ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div className="text-base font-bold text-stone-900">{successNotice}</div>
            <p className="text-xs text-stone-500">Wallet balance updated.</p>
          </div>
        ) : (
          <form onSubmit={handleDeposit} className="space-y-4">
            {/* Amount Selection */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-2">
                Deposit Amount (₹)
              </label>
              <div className="grid grid-cols-3 gap-2 mb-2.5">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handlePresetSelect(val)}
                    className={`py-2 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      amount === val
                        ? 'bg-stone-900 text-white shadow-2xs'
                        : 'bg-stone-50 text-stone-700 hover:bg-stone-100 border border-stone-200/80'
                    }`}
                  >
                    ₹{val.toLocaleString()}
                  </button>
                ))}
              </div>

              <div className="flex items-center rounded-lg bg-white border border-stone-300 focus-within:border-stone-900 overflow-hidden">
                <span className="px-3 py-2 text-stone-500 font-semibold text-xs border-r border-stone-200 bg-stone-50">
                  ₹
                </span>
                <input
                  type="text"
                  value={customAmount}
                  onChange={handleCustomChange}
                  placeholder="Enter amount"
                  className="w-full px-3 py-2 text-stone-900 font-mono text-sm focus:outline-hidden"
                />
              </div>
            </div>

            {/* Payment Method Selector */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-2">
                Payment Channel
              </label>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-stone-100 border border-stone-200/70 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTab('upi')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    tab === 'upi'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>UPI Payment</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('card')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    tab === 'card'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Card / Netbanking</span>
                </button>
              </div>
            </div>

            {/* UPI View */}
            {tab === 'upi' ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700">
                  VPA / UPI ID
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="username@bank"
                  className="w-full px-3 py-2 text-stone-900 font-mono text-xs rounded-lg border border-stone-300 focus:outline-hidden focus:border-stone-900"
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Card Number
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3 py-2 text-stone-900 font-mono text-xs rounded-lg border border-stone-300 focus:outline-hidden focus:border-stone-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Expiry
                    </label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 text-stone-900 font-mono text-xs rounded-lg border border-stone-300 focus:outline-hidden focus:border-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      CVV
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full px-3 py-2 text-stone-900 font-mono text-xs rounded-lg border border-stone-300 focus:outline-hidden focus:border-stone-900"
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing || amount <= 0}
              className="w-full h-11 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
            >
              {isProcessing ? 'Processing Transaction...' : `Deposit ₹${amount.toLocaleString()}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

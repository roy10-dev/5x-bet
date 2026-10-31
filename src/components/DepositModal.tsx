import React, { useState } from 'react';
import { X, CheckCircle, CreditCard, QrCode, Smartphone, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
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
  const [upiId, setUpiId] = useState<string>('member71@okhdfcbank');
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>('gpay');

  // Card fields
  const [cardNumber, setCardNumber] = useState<string>('4532 8921 7840 9924');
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
      const methodLabel = tab === 'upi' ? `UPI (${selectedUpiApp.toUpperCase()})` : 'Credit/Debit Card';
      sounds.playWin();
      onDepositSuccess(amount, methodLabel);
      setSuccessNotice(`₹${amount.toLocaleString()} deposited successfully!`);
      setTimeout(() => {
        setSuccessNotice(null);
        onClose();
      }, 1200);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
              <Zap className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Recharge & Deposit</h3>
              <p className="text-[11px] text-slate-400">Instant credit with 0% gateway fee</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {successNotice ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 animate-bounce">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="text-lg font-bold text-white">{successNotice}</div>
            <p className="text-xs text-slate-400">Your wallet balance is updated in real-time.</p>
          </div>
        ) : (
          <form onSubmit={handleDeposit} className="space-y-4">
            {/* Amount Presets */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Select Deposit Amount (₹)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handlePresetSelect(val)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                      amount === val
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border border-emerald-400 shadow-md shadow-emerald-950'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 border border-slate-700/60'
                    }`}
                  >
                    +₹{val.toLocaleString()}
                  </button>
                ))}
              </div>

              {/* Custom input */}
              <div className="mt-2.5 relative">
                <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                <input
                  type="text"
                  value={customAmount}
                  onChange={handleCustomChange}
                  placeholder="Enter custom amount"
                  className="w-full pl-8 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Payment Method Rail Tabs */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Payment Rail
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setTab('upi');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    tab === 'upi'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border border-emerald-400 shadow'
                      : 'bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  India UPI / VPA
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setTab('card');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    tab === 'card'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border border-emerald-400 shadow'
                      : 'bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  Global Card
                </button>
              </div>
            </div>

            {/* UPI Section */}
            {tab === 'upi' && (
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold">Select UPI App / Intent:</span>
                  <span className="text-[10px] text-emerald-400 font-mono">Instant QR & Auto-confirm</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'gpay', name: 'Google Pay' },
                    { id: 'phonepe', name: 'PhonePe' },
                    { id: 'paytm', name: 'Paytm UPI' },
                  ].map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setSelectedUpiApp(app.id);
                      }}
                      className={`p-2 rounded-lg text-[11px] font-bold text-center border transition-all cursor-pointer ${
                        selectedUpiApp === app.id
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {app.name}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">UPI ID (VPA):</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* QR preview mockup */}
                <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                  <QrCode className="w-10 h-10 text-emerald-400 shrink-0" />
                  <div className="text-[10px] text-slate-400">
                    Scan with any UPI application (GPay, PhonePe, Paytm, BHIM) to approve instant top-up.
                  </div>
                </div>
              </div>
            )}

            {/* Global Card Section */}
            {tab === 'card' && (
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs tracking-wider focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">CVV / CVC</label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs uppercase focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            {/* Security Notice */}
            <div className="flex items-center gap-2 text-[11px] text-slate-400 px-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>PCI-DSS Compliant 256-Bit SSL Encrypted Rail</span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isProcessing || amount <= 0}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-950/60 border border-emerald-400/40 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Processing Gateway Request...
                </>
              ) : (
                <>
                  Deposit ₹{amount.toLocaleString()} Now
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

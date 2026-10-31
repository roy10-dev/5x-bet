import React, { useState } from 'react';
import { X, CheckCircle, ArrowDownToLine, AlertCircle, Building, Smartphone, ArrowRight } from 'lucide-react';
import { sounds } from '../utils/audio';

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletBalance: number;
  onWithdrawSuccess: (amount: number, details: string) => void;
}

export const WithdrawModal: React.FC<WithdrawModalProps> = ({
  isOpen,
  onClose,
  walletBalance,
  onWithdrawSuccess,
}) => {
  const [method, setMethod] = useState<'bank' | 'upi'>('upi');
  const [amount, setAmount] = useState<number>(500);
  const [amountInput, setAmountInput] = useState<string>('500');

  // Bank fields
  const [accountNumber, setAccountNumber] = useState<string>('918273645012');
  const [ifscCode, setIfscCode] = useState<string>('HDFC0001234');
  const [beneficiaryName, setBeneficiaryName] = useState<string>('MEMBER 71');

  // UPI fields
  const [upiId, setUpiId] = useState<string>('member71@upi');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successReceipt, setSuccessReceipt] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    setAmountInput(val);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed)) {
      setAmount(parsed);
    }
  };

  const handleWithdrawAll = () => {
    sounds.playClick();
    const all = Math.floor(walletBalance);
    setAmount(all);
    setAmountInput(all.toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (amount < 100) {
      setErrorMsg('Minimum withdrawal amount is ₹100.');
      return;
    }
    if (amount > walletBalance) {
      setErrorMsg('Withdrawal amount exceeds your available wallet balance.');
      return;
    }

    setIsProcessing(true);
    sounds.playClick();

    setTimeout(() => {
      setIsProcessing(false);
      const detailStr =
        method === 'upi'
          ? `Instant UPI Payout to ${upiId}`
          : `IMPS Bank Transfer to A/C ending in ...${accountNumber.slice(-4)}`;

      sounds.playWin();
      onWithdrawSuccess(amount, detailStr);
      setSuccessReceipt(`Withdrawal of ₹${amount.toLocaleString()} queued! Status: Approved.`);

      setTimeout(() => {
        setSuccessReceipt(null);
        onClose();
      }, 1400);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center">
              <ArrowDownToLine className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Instant Withdrawal</h3>
              <p className="text-[11px] text-slate-400">Direct to Bank / UPI Account</p>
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

        {successReceipt ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center text-rose-400 animate-bounce">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="text-lg font-bold text-white">{successReceipt}</div>
            <p className="text-xs text-slate-400">Funds dispatched via 24x7 IMPS / UPI Fast Rail.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Balance Overview Box */}
            <div className="bg-slate-950/80 rounded-xl p-3 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400 font-medium">Available to Withdraw</span>
                <div className="text-lg font-bold text-amber-300 font-mono">
                  ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <button
                type="button"
                onClick={handleWithdrawAll}
                className="text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-950/60 px-3 py-1.5 rounded-lg border border-rose-800/60 transition-colors cursor-pointer"
              >
                Withdraw All
              </button>
            </div>

            {/* Withdrawal Method Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Payout Destination
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setMethod('upi');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    method === 'upi'
                      ? 'bg-rose-600 text-white border border-rose-400 shadow'
                      : 'bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  UPI ID (VPA)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setMethod('bank');
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    method === 'bank'
                      ? 'bg-rose-600 text-white border border-rose-400 shadow'
                      : 'bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700'
                  }`}
                >
                  <Building className="w-4 h-4" />
                  Bank Account (IMPS)
                </button>
              </div>
            </div>

            {/* UPI ID inputs */}
            {method === 'upi' ? (
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <label className="block text-[11px] text-slate-400">Recipient UPI VPA</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. mobile@paytm"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-rose-500"
                />
              </div>
            ) : (
              /* Bank Account Details */
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Account Number</label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs uppercase focus:outline-none focus:border-rose-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Account Holder</label>
                    <input
                      type="text"
                      value={beneficiaryName}
                      onChange={(e) => setBeneficiaryName(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-rose-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Amount input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Withdrawal Amount (₹)
                </label>
                <span className="text-[10px] text-slate-400">Min: ₹100 • Max: ₹50,000</span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                <input
                  type="text"
                  value={amountInput}
                  onChange={handleAmountChange}
                  className="w-full pl-8 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono font-bold text-sm focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/70 text-rose-300 text-xs flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {errorMsg}
              </div>
            )}

            {/* Fee summary */}
            <div className="text-[11px] text-slate-400 space-y-1 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/80">
              <div className="flex justify-between">
                <span>Withdrawal Fee:</span>
                <span className="text-emerald-400 font-semibold">₹0.00 (0% Free)</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Receipt Time:</span>
                <span className="text-slate-300 font-mono">1 - 5 Minutes</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isProcessing || amount <= 0 || amount > walletBalance}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm shadow-lg shadow-rose-950/60 border border-rose-400/40 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Authorizing IMPS Transfer...
                </>
              ) : (
                <>
                  Confirm Withdrawal of ₹{amount.toLocaleString()}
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

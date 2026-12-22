import React, { useState } from 'react';
import { X, Clock, Smartphone, AlertCircle } from 'lucide-react';
import { sounds } from '../utils/audio';
import { validateManualWithdrawInput } from '../utils/upi';

export interface WithdrawRequestSummary {
  id: string;
  amount: number;
  upiPhone: string;
  upiId: string;
  status: string;
  createdAt: string;
}

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletBalance: number;
  user: { id: string; name?: string; email?: string } | null;
  onRequestSubmitted?: (req: WithdrawRequestSummary) => void;
}

export const WithdrawModal: React.FC<WithdrawModalProps> = ({
  isOpen,
  onClose,
  walletBalance,
  user,
  onRequestSubmitted,
}) => {
  const [amountInput, setAmountInput] = useState<string>('');
  const [upiPhone, setUpiPhone] = useState<string>('');
  const [upiId, setUpiId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedRequest, setSubmittedRequest] = useState<WithdrawRequestSummary | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    sounds.playClick();
    setSubmittedRequest(null);
    setErrorMsg(null);
    onClose();
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    setAmountInput(val);
    setErrorMsg(null);
  };

  const handleWithdrawAll = () => {
    sounds.playClick();
    const all = Math.floor(walletBalance);
    setAmountInput(all > 0 ? all.toString() : '');
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Please sign in to submit a withdrawal request.');
      return;
    }

    const check = validateManualWithdrawInput({
      rawAmount: amountInput,
      upiPhone,
      upiId,
      walletBalance,
    });

    if (!check.valid) {
      setErrorMsg(check.error || 'Please check your withdrawal details.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    sounds.playClick();

    try {
      const response = await fetch('/api/withdraw-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          username: user.name || user.email?.split('@')[0] || 'Player',
          email: user.email || '',
          amount: check.amount,
          upiPhone: check.upiPhone,
          upiId: check.upiId,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.success) {
        setErrorMsg(data?.error || 'Could not submit withdrawal request.');
        return;
      }
      setSubmittedRequest(data.request);
      onRequestSubmitted?.(data.request);
      setAmountInput('');
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manual UPI Withdrawal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md bg-white border-2 border-slate-200/90 dark:bg-[#10243e] dark:border-[#1c406d] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#1c406d]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#0099ff] text-white flex items-center justify-center font-black text-xs shadow-xs">
              ↓
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                UPI Withdrawal
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Manual UPI payout · Min ₹100
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close withdraw modal"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#15325b] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedRequest ? (
          <div className="py-4 space-y-4 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-500/40 text-xs font-black uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5" />
              <span>Pending admin verification</span>
            </div>

            <div className="text-lg font-black text-slate-900 dark:text-white">
              Withdrawal Request Submitted
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b192c] border border-slate-200 dark:border-[#1c406d] text-left text-xs space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-sans">Request ID</span>
                <span className="font-bold text-slate-900 dark:text-white">{submittedRequest.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-sans">Amount</span>
                <span className="font-bold text-blue-600 dark:text-cyan-300">₹{submittedRequest.amount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-sans">UPI Phone</span>
                <span className="font-bold text-slate-900 dark:text-white">{submittedRequest.upiPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-sans">UPI ID</span>
                <span className="font-bold text-slate-900 dark:text-white">{submittedRequest.upiId}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              The admin will manually send the money to your UPI after review.
            </p>

            <button
              type="button"
              onClick={handleClose}
              className="w-full h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Balance info card */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b192c] border border-slate-200 dark:border-[#1c406d] flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-semibold">Available Balance:</span>
              <span className="font-mono font-black text-blue-600 dark:text-cyan-300 text-sm tabular-nums">
                ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {/* 1. Amount input */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                <span>1. Withdrawal Amount (₹)</span>
                <button
                  type="button"
                  onClick={handleWithdrawAll}
                  className="text-[#0099ff] hover:underline cursor-pointer font-bold lowercase tracking-normal"
                >
                  Withdraw All
                </button>
              </div>
              <div className="flex items-center rounded-xl bg-slate-50 border border-slate-300 dark:bg-[#0b192c] dark:border-[#1c406d] focus-within:border-[#0099ff] overflow-hidden">
                <span className="px-3.5 py-2 text-slate-500 dark:text-slate-400 font-bold text-xs border-r border-slate-200 dark:border-[#1c406d] bg-slate-100 dark:bg-[#15325b]/50">
                  ₹
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Withdrawal amount"
                  value={amountInput}
                  onChange={handleAmountChange}
                  placeholder="Min ₹100"
                  required
                  className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono font-bold text-sm bg-transparent focus:outline-hidden"
                />
              </div>
            </div>

            {/* 2. UPI Phone Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                2. UPI Phone Number
              </label>
              <div className="flex items-center rounded-xl bg-slate-50 border border-slate-300 dark:bg-[#0b192c] dark:border-[#1c406d] focus-within:border-[#0099ff] overflow-hidden">
                <span className="px-3 py-2 text-slate-500 dark:text-slate-400 font-mono font-bold text-xs border-r border-slate-200 dark:border-[#1c406d] bg-slate-100 dark:bg-[#15325b]/50">
                  +91
                </span>
                <input
                  type="tel"
                  aria-label="UPI Phone Number"
                  value={upiPhone}
                  onChange={(e) => {
                    setUpiPhone(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="10-digit mobile number"
                  required
                  className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono font-bold text-xs bg-transparent focus:outline-hidden"
                />
              </div>
            </div>

            {/* 3. UPI ID */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#0099ff]" />
                <span>3. UPI ID</span>
              </label>
              <input
                type="text"
                aria-label="UPI ID"
                value={upiId}
                onChange={(e) => {
                  setUpiId(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="yourname@okhdfcbank"
                required
                className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-xl border border-slate-300 dark:border-[#1c406d] bg-slate-50 dark:bg-[#0b192c] focus:outline-hidden focus:border-[#0099ff]"
              />
            </div>

            {/* Clear manual review notice */}
            <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/40 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
              The admin will manually send the money to your UPI after review. No automatic payout is executed.
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-1.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/80 p-2.5 rounded-xl border border-rose-300 dark:border-rose-500/60"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] active:scale-[0.99] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Submitting Request...' : 'Submit Withdrawal Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

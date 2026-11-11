import React, { useState } from 'react';
import { X, CheckCircle, Building, Smartphone, ShieldCheck } from 'lucide-react';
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
  const [beneficiaryName, setBeneficiaryName] = useState<string>('PLAYER ONE');

  // UPI fields
  const [upiId, setUpiId] = useState<string>('player@upi');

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
      setErrorMsg('Withdrawal amount exceeds available wallet balance.');
      return;
    }

    setIsProcessing(true);
    sounds.playClick();

    setTimeout(() => {
      setIsProcessing(false);
      const detailStr =
        method === 'upi'
          ? `Instant UPI Payout to ${upiId}`
          : `IMPS Transfer to A/C ending in ...${accountNumber.slice(-4)}`;

      sounds.playWin();
      onWithdrawSuccess(amount, detailStr);
      setSuccessReceipt(`Withdrawal of ₹${amount.toLocaleString()} queued!`);

      setTimeout(() => {
        setSuccessReceipt(null);
        onClose();
      }, 1200);
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white border-2 border-slate-200/90 dark:bg-[#10243e] dark:border-[#1c406d] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#1c406d]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#0099ff] text-white flex items-center justify-center font-black text-xs shadow-xs">
              ↓
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Withdraw Funds</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Transfer to your verified UPI / Bank account</p>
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

        {successReceipt ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-2">
            <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-md">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="text-lg font-black text-slate-900 dark:text-white">{successReceipt}</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Payout queued for transfer via instant payout rail.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Balance info card */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b192c] border border-slate-200 dark:border-[#1c406d] flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-semibold">Available Balance:</span>
              <span className="font-mono font-black text-blue-600 dark:text-cyan-300 text-sm tabular-nums">
                ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            {/* Amount input */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                <span>Withdrawal Amount (₹)</span>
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
                  value={amountInput}
                  onChange={handleAmountChange}
                  placeholder="Enter amount"
                  className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono font-bold text-sm bg-transparent focus:outline-hidden"
                />
              </div>
            </div>

            {/* Destination Channel */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                Payout Channel
              </label>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200 dark:bg-[#0b192c] dark:border-[#1c406d] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMethod('upi')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    method === 'upi'
                      ? 'bg-[#0099ff] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Instant UPI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('bank')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    method === 'bank'
                      ? 'bg-[#0099ff] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Building className="w-3.5 h-3.5" />
                  <span>Bank Account</span>
                </button>
              </div>
            </div>

            {method === 'upi' ? (
              <div className="space-y-1 bg-slate-50 dark:bg-[#0b192c] p-3 rounded-xl border border-slate-200 dark:border-[#1c406d]">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  UPI VPA / Handle
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@upi"
                  className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-lg border border-slate-300 dark:border-[#1c406d] bg-white dark:bg-[#15325b] focus:outline-hidden focus:border-[#0099ff]"
                />
              </div>
            ) : (
              <div className="space-y-2.5 bg-slate-50 dark:bg-[#0b192c] p-3 rounded-xl border border-slate-200 dark:border-[#1c406d]">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Beneficiary Name
                  </label>
                  <input
                    type="text"
                    value={beneficiaryName}
                    onChange={(e) => setBeneficiaryName(e.target.value)}
                    className="w-full px-3 py-2 text-slate-900 dark:text-white text-xs rounded-lg border border-slate-300 dark:border-[#1c406d] bg-white dark:bg-[#15325b] focus:outline-hidden focus:border-[#0099ff]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Account Number
                    </label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-lg border border-slate-300 dark:border-[#1c406d] bg-white dark:bg-[#15325b] focus:outline-hidden focus:border-[#0099ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value)}
                      className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-lg border border-slate-300 dark:border-[#1c406d] bg-white dark:bg-[#15325b] focus:outline-hidden focus:border-[#0099ff] uppercase"
                    />
                  </div>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/80 p-2.5 rounded-xl border border-rose-300 dark:border-rose-500/60">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing || amount <= 0}
              className="w-full h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] active:scale-[0.99] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              {isProcessing ? 'Submitting Request...' : `Withdraw ₹${amount.toLocaleString()} Now`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

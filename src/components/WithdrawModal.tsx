import React, { useState } from 'react';
import { X, CheckCircle, ArrowDownToLine, Building, Smartphone } from 'lucide-react';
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
      setSuccessReceipt(`Withdrawal of ₹${amount.toLocaleString()} requested.`);

      setTimeout(() => {
        setSuccessReceipt(null);
        onClose();
      }, 1000);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-2xl p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="font-bold text-stone-900 text-base">Withdraw Funds</h3>
            <p className="text-xs text-stone-500">Transfer funds to your verified account</p>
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

        {successReceipt ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div className="text-base font-bold text-stone-900">{successReceipt}</div>
            <p className="text-xs text-stone-500">Payout queued for transfer.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Balance info card */}
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex items-center justify-between text-xs">
              <span className="text-stone-500 font-medium">Available Balance:</span>
              <span className="font-mono font-bold text-stone-900 tabular-nums">
                ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            {/* Amount input */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-stone-700 mb-1.5">
                <span>Withdrawal Amount (₹)</span>
                <button
                  type="button"
                  onClick={handleWithdrawAll}
                  className="text-stone-500 hover:text-stone-900 cursor-pointer font-medium"
                >
                  Withdraw All
                </button>
              </div>
              <div className="flex items-center rounded-lg bg-white border border-stone-300 focus-within:border-stone-900 overflow-hidden">
                <span className="px-3 py-2 text-stone-500 font-semibold text-xs border-r border-stone-200 bg-stone-50">
                  ₹
                </span>
                <input
                  type="text"
                  value={amountInput}
                  onChange={handleAmountChange}
                  placeholder="Enter amount"
                  className="w-full px-3 py-2 text-stone-900 font-mono text-sm focus:outline-hidden"
                />
              </div>
            </div>

            {/* Destination Channel */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Destination
              </label>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-stone-100 border border-stone-200/70 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMethod('upi')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    method === 'upi'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>UPI VPA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('bank')}
                  className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    method === 'bank'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  <Building className="w-3.5 h-3.5" />
                  <span>Bank Account</span>
                </button>
              </div>
            </div>

            {method === 'upi' ? (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-stone-700">
                  UPI VPA
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@upi"
                  className="w-full px-3 py-2 text-stone-900 font-mono text-xs rounded-lg border border-stone-300 focus:outline-hidden focus:border-stone-900"
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Beneficiary Name
                  </label>
                  <input
                    type="text"
                    value={beneficiaryName}
                    onChange={(e) => setBeneficiaryName(e.target.value)}
                    className="w-full px-3 py-2 text-stone-900 text-xs rounded-lg border border-stone-300 focus:outline-hidden focus:border-stone-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Account Number
                    </label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full px-3 py-2 text-stone-900 font-mono text-xs rounded-lg border border-stone-300 focus:outline-hidden focus:border-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value)}
                      className="w-full px-3 py-2 text-stone-900 font-mono text-xs rounded-lg border border-stone-300 focus:outline-hidden focus:border-stone-900 uppercase"
                    />
                  </div>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing || amount <= 0}
              className="w-full h-11 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
            >
              {isProcessing ? 'Submitting Request...' : `Withdraw ₹${amount.toLocaleString()}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

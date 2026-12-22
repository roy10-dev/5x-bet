import React, { useState } from 'react';
import { X, Copy, Check, AlertCircle, Clock, QrCode, Smartphone } from 'lucide-react';
import { sounds } from '../utils/audio';
import {
  MAX_UPI_DEPOSIT_INR,
  MIN_UPI_AMOUNT_INR,
  sanitizeImageUrl,
  validateManualDepositInput,
} from '../utils/upi';

export interface DepositRequestSummary {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  utr?: string;
}

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: { id: string; name?: string; email?: string } | null;
  onRequestSubmitted?: (req: DepositRequestSummary) => void;
}

export const DepositModal: React.FC<DepositModalProps> = ({
  isOpen,
  onClose,
  user,
  onRequestSubmitted,
}) => {
  const [customAmount, setCustomAmount] = useState<string>('500');
  const [utr, setUtr] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedRequest, setSubmittedRequest] = useState<DepositRequestSummary | null>(null);
  const [copiedUpi, setCopiedUpi] = useState<boolean>(false);

  if (!isOpen) return null;

  const adminUpiId = String(import.meta.env.VITE_ADMIN_UPI_ID || 'asishsarkar474@ibl').trim() || 'asishsarkar474@ibl';
  const qrImageUrl = sanitizeImageUrl(
    import.meta.env.VITE_ADMIN_UPI_QR_URL as string | undefined,
    '/assets/aistudio/57554f1b-9def-4faa-b9a1-a6a661ad5c1e_17b903a1.jpeg'
  );
  const presets = [100, 300, 500, 1000, 2000, 5000];
  const validation = validateManualDepositInput(customAmount);

  const handleClose = () => {
    sounds.playClick();
    setSubmittedRequest(null);
    setErrorMessage(null);
    setUtr('');
    onClose();
  };

  const handleCopyUpi = () => {
    sounds.playClick();
    navigator.clipboard?.writeText(adminUpiId).catch(() => undefined);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handlePresetSelect = (val: number) => {
    sounds.playClick();
    setCustomAmount(val.toString());
    setErrorMessage(null);
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    setCustomAmount(val);
    const nextCheck = validateManualDepositInput(val);
    setErrorMessage(val.length > 0 && !nextCheck.valid ? nextCheck.error : null);
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMessage('Please sign in to submit a deposit request.');
      return;
    }

    const check = validateManualDepositInput(customAmount);
    if (!check.valid) {
      setErrorMessage(check.error || 'Please enter a valid deposit amount.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    sounds.playClick();

    try {
      const response = await fetch('/api/deposit-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          username: user.name || user.email?.split('@')[0] || 'Player',
          email: user.email || '',
          amount: check.amount,
          utr: utr.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.success) {
        setErrorMessage(data?.error || 'Failed to submit deposit request.');
        return;
      }
      setSubmittedRequest(data.request);
      onRequestSubmitted?.(data.request);
    } catch {
      setErrorMessage('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manual UPI Deposit"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md bg-white border-2 border-slate-200/90 dark:bg-[#10243e] dark:border-[#1c406d] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#1c406d]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#8bc53f] text-slate-950 flex items-center justify-center font-black text-xs shadow-xs">
              ₹
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                UPI Deposit
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Manual UPI only · ₹{MIN_UPI_AMOUNT_INR.toLocaleString('en-IN')} – ₹{MAX_UPI_DEPOSIT_INR.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close deposit modal"
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#15325b] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedRequest ? (
          <div className="space-y-4 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-500/40 text-xs font-black uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5" />
              <span>Pending admin verification</span>
            </div>

            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Please send <span className="font-mono font-black text-blue-600 dark:text-cyan-300">₹{submittedRequest.amount.toLocaleString('en-IN')}</span> via UPI
            </div>

            {/* UPI QR Code */}
            <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 dark:bg-[#0b192c] border border-slate-200 dark:border-[#1c406d] space-y-3">
              <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-xs">
                <img
                  src={qrImageUrl}
                  alt="Admin UPI QR Code"
                  className="w-48 h-48 object-contain"
                />
              </div>

              <div className="w-full space-y-1.5 text-left">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Smartphone className="w-3 h-3" />
                  <span>UPI Pay ID</span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#15325b] border border-slate-300 dark:border-[#244c80]">
                  <span data-testid="admin-upi-id" className="font-mono font-bold text-xs text-slate-900 dark:text-white truncate">
                    {adminUpiId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="px-2.5 py-1 rounded-lg bg-[#0099ff] hover:bg-[#0077cc] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                  >
                    {copiedUpi ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-blue-50 dark:bg-[#0b192c] border border-blue-200 dark:border-[#1c406d] text-left text-xs space-y-1 text-slate-700 dark:text-slate-300">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-slate-500 dark:text-slate-400">Request ID:</span>
                <span className="font-bold text-slate-900 dark:text-white">{submittedRequest.id}</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Your wallet will NOT be credited automatically. Once you complete the UPI transfer, the admin will verify and credit your account manually.
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="w-full h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleDepositSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-[#0b192c] border border-blue-200 dark:border-[#1c406d] flex items-start gap-2.5 text-xs">
              <QrCode className="w-4 h-4 text-[#0099ff] shrink-0 mt-0.5" />
              <div className="text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong>Manual UPI Verification:</strong> Enter your amount and click Deposit to view the UPI QR code and Pay ID. Your request is sent to the admin for manual verification before balance credit.
              </div>
            </div>

            {/* Amount Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Deposit Amount (₹ INR)
                </label>
                <span className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                  ₹100 – ₹1,00,000
                </span>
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
                  placeholder="₹100 – ₹1,00,000"
                  className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono font-bold text-sm bg-transparent focus:outline-hidden"
                />
              </div>
            </div>

            {/* Optional UTR / Ref Note */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                UTR / Reference Note <span className="text-slate-400 font-normal normal-case">(Optional)</span>
              </label>
              <input
                type="text"
                maxLength={40}
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="Enter 12-digit UTR if already paid"
                className="w-full px-3 py-2 text-slate-900 dark:text-white font-mono text-xs rounded-xl border border-slate-300 dark:border-[#1c406d] bg-slate-50 dark:bg-[#0b192c] focus:outline-hidden focus:border-[#0099ff]"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/40 rounded-xl p-2.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !validation.valid}
              className="w-full h-11 rounded-xl bg-[#8bc53f] hover:bg-[#7cb337] active:scale-[0.99] text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              {isSubmitting
                ? 'Creating Deposit Request...'
                : !validation.valid
                ? 'Enter Valid Deposit Amount'
                : `Deposit ₹${validation.amount.toLocaleString('en-IN')}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

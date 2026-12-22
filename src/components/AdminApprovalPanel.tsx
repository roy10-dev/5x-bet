import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, Lock, RefreshCw, LogOut } from 'lucide-react';
import { sounds } from '../utils/audio';

interface AdminPaymentRequest {
  id: string;
  kind: 'deposit' | 'withdraw';
  userId: string;
  username: string;
  email?: string;
  amount: number;
  upiPhone?: string;
  upiId?: string;
  utr?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

interface AdminApprovalPanelProps {
  onBalanceChanged?: () => void;
}

export const AdminApprovalPanel: React.FC<AdminApprovalPanelProps> = ({
  onBalanceChanged,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null); // Kept strictly in memory
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [requests, setRequests] = useState<AdminPaymentRequest[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const data = await res.json();
        setNeedsSetup(Boolean(data.needsSetup));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isOpen) {
      void checkStatus();
    }
  }, [isOpen]);

  const fetchRequests = async (token: string) => {
    setIsLoading(true);
    setActionError(null);
    try {
      const res = await fetch('/api/admin/requests', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAuthError('Session expired. Enter your admin passcode again.');
        return;
      }
      const data = await res.json();
      if (data?.success && Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
    } catch {
      setActionError('Failed to load requests.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoading(true);
    sounds.playClick();

    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || 'Verification failed.');
        return;
      }
      setPasscode('');
      setNeedsSetup(false);
      setAdminToken(data.token);
      await fetchRequests(data.token);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDecision = async (id: string, decision: 'approve' | 'reject') => {
    if (!adminToken) return;
    sounds.playClick();
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/requests/${encodeURIComponent(id)}/${decision}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setActionError(data?.error || `Failed to ${decision} request.`);
        return;
      }
      await fetchRequests(adminToken);
      if (decision === 'approve') {
        onBalanceChanged?.();
      }
    } catch {
      setActionError('Network error while updating request.');
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="bg-white border-2 border-slate-200/90 shadow-sm text-slate-900 dark:bg-gradient-to-b dark:from-[#152e50] dark:to-[#0a182c] dark:border-[#255085] dark:text-white rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#0099ff]" />
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
              Admin Approval Checklist
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Manually approve or reject pending UPI deposits &amp; withdrawals
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            setIsOpen((prev) => !prev);
          }}
          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#193d6b] dark:hover:bg-[#204d85] border border-slate-300 dark:border-[#2d64a6] text-xs font-bold cursor-pointer"
        >
          {isOpen ? 'Hide' : 'Open Admin'}
        </button>
      </div>

      {isOpen && (
        <div className="pt-3 border-t border-slate-200 dark:border-[#214775] space-y-3">
          {!adminToken ? (
            <form onSubmit={handleAuthSubmit} className="space-y-2.5 max-w-sm">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {needsSetup
                    ? 'First-Run Setup: Create Admin Passcode (min 8 chars)'
                    : 'Enter Admin Passcode'}
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={needsSetup ? 'Set new admin passcode' : 'Admin passcode'}
                  required
                  minLength={needsSetup ? 8 : 1}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-[#1c406d] bg-slate-50 dark:bg-[#0b192c] text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-[#0099ff]"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2 rounded-xl bg-[#0099ff] hover:bg-[#0077cc] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {needsSetup ? 'Set & Unlock' : 'Unlock'}
                </button>
              </div>
              {needsSetup && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  Tip: For production, set <code>ADMIN_PASSCODE</code> in your server environment settings.
                </p>
              )}
              {authError && (
                <div role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {authError}
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Pending Requests: <span className="font-mono text-amber-600 dark:text-amber-300">{pendingCount}</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fetchRequests(adminToken)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#193d6b] dark:hover:bg-[#204d85] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminToken(null);
                      setRequests([]);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Lock</span>
                  </button>
                </div>
              </div>

              {actionError && (
                <div role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 rounded-lg p-2">
                  {actionError}
                </div>
              )}

              {requests.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No manual UPI deposit or withdrawal requests yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {requests.map((req) => (
                    <div
                      key={req.id}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50 dark:border-[#1f4777] dark:bg-[#0b192c] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase ${
                              req.kind === 'deposit'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-500/40'
                                : 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/80 dark:text-cyan-300 dark:border-cyan-500/40'
                            }`}
                          >
                            {req.kind}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase ${
                              req.status === 'PENDING'
                                ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-500/40'
                                : req.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-500/40'
                                : 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-500/40'
                            }`}
                          >
                            {req.status}
                          </span>
                          <span className="font-mono font-black text-slate-900 dark:text-white">
                            ₹{req.amount.toLocaleString('en-IN')}
                          </span>
                          <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                            {req.username}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all">
                          {req.id} · UID: {req.userId}
                          {req.utr ? ` · UTR: ${req.utr}` : ''}
                          {req.upiPhone ? ` · Phone: ${req.upiPhone}` : ''}
                          {req.upiId ? ` · UPI: ${req.upiId}` : ''}
                        </div>
                      </div>

                      {req.status === 'PENDING' && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDecision(req.id, 'approve')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(req.id, 'reject')}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

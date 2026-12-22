export const MIN_UPI_AMOUNT_INR = 100;
export const MAX_UPI_DEPOSIT_INR = 100000;

export function getAvatarInitial(name?: string | null, email?: string | null): string {
  const cleanName = (name || '').trim();
  if (cleanName.length > 0) {
    return cleanName[0].toUpperCase();
  }
  const cleanEmail = (email || '').trim();
  if (cleanEmail.length > 0) {
    return cleanEmail[0].toUpperCase();
  }
  return 'U';
}

export function normalizeUpiPhone(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function isValidUpiPhone(raw: string): boolean {
  const normalized = normalizeUpiPhone(raw);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function isValidUpiId(raw: string): boolean {
  const trimmed = (raw || '').trim();
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(trimmed);
}

export function sanitizeImageUrl(
  rawUrl?: string | null,
  fallback = '/assets/aistudio/57554f1b-9def-4faa-b9a1-a6a661ad5c1e_17b903a1.jpeg'
): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function validateManualDepositInput(rawAmount: string): {
  valid: boolean;
  amount: number;
  error: string | null;
} {
  const trimmed = (rawAmount || '').trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return { valid: false, amount: 0, error: 'Please enter a valid whole rupee amount.' };
  }
  const amount = Number(trimmed);
  if (!Number.isSafeInteger(amount) || amount < MIN_UPI_AMOUNT_INR) {
    return { valid: false, amount, error: `Minimum deposit amount is ₹${MIN_UPI_AMOUNT_INR}.` };
  }
  if (amount > MAX_UPI_DEPOSIT_INR) {
    return { valid: false, amount, error: `Maximum deposit amount is ₹${MAX_UPI_DEPOSIT_INR.toLocaleString('en-IN')}.` };
  }
  return { valid: true, amount, error: null };
}

export function validateManualWithdrawInput(params: {
  rawAmount: string;
  upiPhone: string;
  upiId: string;
  walletBalance: number;
}): {
  valid: boolean;
  amount: number;
  upiPhone: string;
  upiId: string;
  error: string | null;
} {
  const trimmedAmount = (params.rawAmount || '').trim();
  const normalizedPhone = normalizeUpiPhone(params.upiPhone);
  const trimmedUpiId = (params.upiId || '').trim();

  if (!trimmedAmount || !/^\d+$/.test(trimmedAmount)) {
    return {
      valid: false,
      amount: 0,
      upiPhone: normalizedPhone,
      upiId: trimmedUpiId,
      error: 'Please enter a valid whole rupee amount.',
    };
  }

  const amount = Number(trimmedAmount);
  if (!Number.isSafeInteger(amount) || amount < MIN_UPI_AMOUNT_INR) {
    return {
      valid: false,
      amount,
      upiPhone: normalizedPhone,
      upiId: trimmedUpiId,
      error: `Minimum withdrawal amount is ₹${MIN_UPI_AMOUNT_INR}.`,
    };
  }

  if (amount > params.walletBalance) {
    return {
      valid: false,
      amount,
      upiPhone: normalizedPhone,
      upiId: trimmedUpiId,
      error: 'Withdrawal amount exceeds available wallet balance.',
    };
  }

  if (!isValidUpiPhone(normalizedPhone)) {
    return {
      valid: false,
      amount,
      upiPhone: normalizedPhone,
      upiId: trimmedUpiId,
      error: 'Enter a valid 10-digit UPI phone number.',
    };
  }

  if (!isValidUpiId(trimmedUpiId)) {
    return {
      valid: false,
      amount,
      upiPhone: normalizedPhone,
      upiId: trimmedUpiId,
      error: 'Enter a valid UPI ID (for example: name@okhdfcbank).',
    };
  }

  return {
    valid: true,
    amount,
    upiPhone: normalizedPhone,
    upiId: trimmedUpiId,
    error: null,
  };
}

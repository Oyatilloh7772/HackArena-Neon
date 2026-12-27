// Pure integer financial ledger & organizer payout balance engine.
// Strictly separates TEST/SANDBOX transactions from LIVE real money.

import type { CurrencyCode } from './pricing.ts';

export type FinanceMode = 'TEST' | 'LIVE';

export type PayoutStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'PROCESSING'
  | 'PAID'
  | 'REJECTED'
  | 'CANCELLED';

export interface FinancePaymentLike {
  currency: CurrencyCode;
  grossMinor: number;
  commissionMinor: number;
  netMinor: number;
  status: string;
  mode?: string;
}

export interface FinancePayoutLike {
  currency: CurrencyCode;
  amountMinor: number;
  status: PayoutStatus | string;
  mode?: string;
}

export interface OrganizerBalanceSummary {
  currency: CurrencyCode;
  mode: FinanceMode;
  grossMinor: number;
  commissionMinor: number;
  netEarnedMinor: number;
  pendingConfirmationMinor: number;
  reservedForPayoutMinor: number;
  paidOutMinor: number;
  availableMinor: number;
  refundedMinor: number;
  succeededCount: number;
  refundedCount: number;
}

export function normalizeFinanceMode(mode?: string): FinanceMode {
  return mode === 'LIVE' ? 'LIVE' : 'TEST';
}

export function isPaymentInMode(paymentMode: string | undefined, targetMode: FinanceMode): boolean {
  return normalizeFinanceMode(paymentMode) === targetMode;
}

export function isPayoutInMode(payoutMode: string | undefined, targetMode: FinanceMode): boolean {
  return normalizeFinanceMode(payoutMode) === targetMode;
}

export function computeOrganizerBalance(params: {
  payments: FinancePaymentLike[];
  payouts: FinancePayoutLike[];
  currency: CurrencyCode;
  mode: FinanceMode;
}): OrganizerBalanceSummary {
  const { currency, mode } = params;
  const scopedPayments = params.payments.filter(
    (p) => p.currency === currency && isPaymentInMode(p.mode, mode),
  );
  const scopedPayouts = params.payouts.filter(
    (po) => po.currency === currency && isPayoutInMode(po.mode, mode),
  );

  let grossMinor = 0;
  let commissionMinor = 0;
  let netEarnedMinor = 0;
  let pendingConfirmationMinor = 0;
  let refundedMinor = 0;
  let succeededCount = 0;
  let refundedCount = 0;

  for (const p of scopedPayments) {
    if (p.status === 'SUCCEEDED') {
      grossMinor += Math.max(0, Math.round(p.grossMinor || 0));
      commissionMinor += Math.max(0, Math.round(p.commissionMinor || 0));
      netEarnedMinor += Math.max(0, Math.round(p.netMinor || 0));
      succeededCount += 1;
    } else if (p.status === 'PENDING' || p.status === 'PROCESSING') {
      pendingConfirmationMinor += Math.max(0, Math.round(p.netMinor || 0));
    } else if (p.status === 'REFUNDED' || p.status === 'PARTIALLY_REFUNDED') {
      refundedMinor += Math.max(0, Math.round(p.grossMinor || 0));
      refundedCount += 1;
    }
  }

  let reservedForPayoutMinor = 0;
  let paidOutMinor = 0;

  for (const po of scopedPayouts) {
    const amt = Math.max(0, Math.round(po.amountMinor || 0));
    if (po.status === 'PENDING' || po.status === 'APPROVED' || po.status === 'PROCESSING') {
      reservedForPayoutMinor += amt;
    } else if (po.status === 'PAID') {
      paidOutMinor += amt;
    }
    // REJECTED and CANCELLED automatically release reserved amount back to available balance.
  }

  const availableMinor = Math.max(0, netEarnedMinor - reservedForPayoutMinor - paidOutMinor);

  return {
    currency,
    mode,
    grossMinor,
    commissionMinor,
    netEarnedMinor,
    pendingConfirmationMinor,
    reservedForPayoutMinor,
    paidOutMinor,
    availableMinor,
    refundedMinor,
    succeededCount,
    refundedCount,
  };
}

export function canRequestPayout(params: {
  availableMinor: number;
  requestedMinor: number;
}): { ok: boolean; error?: 'INVALID_AMOUNT' | 'INSUFFICIENT_BALANCE' } {
  if (!Number.isInteger(params.requestedMinor) || params.requestedMinor <= 0) {
    return { ok: false, error: 'INVALID_AMOUNT' };
  }
  if (params.requestedMinor > params.availableMinor) {
    return { ok: false, error: 'INSUFFICIENT_BALANCE' };
  }
  return { ok: true };
}

const PAYOUT_TRANSITIONS: Record<PayoutStatus, PayoutStatus[]> = {
  PENDING: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['PROCESSING', 'PAID', 'REJECTED', 'CANCELLED'],
  PROCESSING: ['PAID', 'REJECTED'],
  PAID: [],
  REJECTED: [],
  CANCELLED: [],
};

export function canTransitionPayoutStatus(from: PayoutStatus, to: PayoutStatus): boolean {
  return PAYOUT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function validatePayoutTransitionPayload(params: {
  to: PayoutStatus;
  transactionNumber?: string;
  rejectionReason?: string;
}): { ok: boolean; error?: 'TRANSACTION_NUMBER_REQUIRED' | 'REJECTION_REASON_REQUIRED' } {
  if (params.to === 'PAID' && !(params.transactionNumber || '').trim()) {
    return { ok: false, error: 'TRANSACTION_NUMBER_REQUIRED' };
  }
  if (params.to === 'REJECTED' && !(params.rejectionReason || '').trim()) {
    return { ok: false, error: 'REJECTION_REASON_REQUIRED' };
  }
  return { ok: true };
}

export function getPayoutStatusLabel(
  status: PayoutStatus | string,
  lang: 'ru' | 'en' | 'uz',
): string {
  const map: Record<string, { ru: string; en: string; uz: string }> = {
    PENDING: { ru: 'Ожидает рассмотрения', en: 'Pending review', uz: "Ko‘rib chiqilmoqda" },
    APPROVED: { ru: 'Одобрено', en: 'Approved', uz: 'Tasdiqlangan' },
    PROCESSING: { ru: 'В обработке', en: 'Processing', uz: 'Jarayonda' },
    PAID: { ru: 'Выплачено', en: 'Paid', uz: "To‘langan" },
    REJECTED: { ru: 'Отклонено', en: 'Rejected', uz: 'Rad etilgan' },
    CANCELLED: { ru: 'Отменено', en: 'Cancelled', uz: 'Bekor qilingan' },
  };
  return map[status]?.[lang] ?? status;
}

export function getPayoutStatusTone(
  status: PayoutStatus | string,
): 'success' | 'warning' | 'error' | 'cyan' | 'purple' | 'neutral' {
  switch (status) {
    case 'PAID':
      return 'success';
    case 'APPROVED':
      return 'cyan';
    case 'PROCESSING':
      return 'purple';
    case 'PENDING':
      return 'warning';
    case 'REJECTED':
      return 'error';
    default:
      return 'neutral';
  }
}

export type FinancePeriod = 'day' | 'week' | 'month' | 'year';

export function buildFinanceTimeSeries<
  T extends { createdAt?: string; currency: CurrencyCode; grossMinor: number; commissionMinor: number; status: string; mode?: string },
>(
  payments: T[],
  period: FinancePeriod,
  currency: CurrencyCode,
  mode: FinanceMode,
): Array<{ bucket: string; gross: number; commission: number; net: number }> {
  const map = new Map<string, { bucket: string; gross: number; commission: number; net: number }>();

  for (const p of payments) {
    if (p.status !== 'SUCCEEDED') continue;
    if (p.currency !== currency || !isPaymentInMode(p.mode, mode)) continue;
    const ts = Date.parse(p.createdAt || '');
    if (Number.isNaN(ts)) continue;
    const d = new Date(ts);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');

    let bucket = `${y}-${m}`;
    if (period === 'day') {
      bucket = `${y}-${m}-${day}`;
    } else if (period === 'week') {
      const jan1 = new Date(Date.UTC(y, 0, 1));
      const week = Math.ceil(((d.getTime() - jan1.getTime()) / 86_400_000 + jan1.getUTCDay() + 1) / 7);
      bucket = `${y}-W${String(week).padStart(2, '0')}`;
    } else if (period === 'year') {
      bucket = `${y}`;
    }

    const prev = map.get(bucket) || { bucket, gross: 0, commission: 0, net: 0 };
    prev.gross += Math.round((p.grossMinor || 0) / 100);
    prev.commission += Math.round((p.commissionMinor || 0) / 100);
    prev.net += Math.round(((p.grossMinor || 0) - (p.commissionMinor || 0)) / 100);
    map.set(bucket, prev);
  }

  return Array.from(map.values()).sort((a, b) => a.bucket.localeCompare(b.bucket));
}

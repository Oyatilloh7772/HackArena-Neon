// Decoupled pure pricing & currency calculation engine.
// ALL arithmetic uses integer minor units (USD cents, EUR cents, UZS tiyin)
// to strictly avoid floating-point rounding drift in financial operations.

export type CurrencyCode = 'USD' | 'UZS' | 'EUR';
export type RegistrationTier = 'STANDARD' | 'EARLY_BIRD' | 'VIP';
export type ParticipationType = 'INDIVIDUAL' | 'TEAM';

export interface PriceCalculationInput {
  baseFeeMinor: number; // In hackathon currency minor units (e.g., 4900 = $49.00)
  sourceCurrency: CurrencyCode;
  targetCurrency: CurrencyCode;
  tier: RegistrationTier;
  earlyBirdDiscountPct?: number; // 0..100 integer
  couponDiscountPct?: number; // 0..100 integer
  commissionPct: number; // 0..50 integer (platform commission percentage)
}

export interface PriceBreakdown {
  currency: CurrencyCode;
  baseAmountMinor: number;
  tierAdjustmentMinor: number;
  subtotalMinor: number;
  discountMinor: number;
  totalAmountMinor: number;
  commissionMinor: number;
  netOrganizerMinor: number;
  isFree: boolean;
}

// Fixed integer exchange ratios relative to 1 USD cent (scaled by 1_000_000 for exact integer conversion)
// USD: 1 USD = 100 minor (cents)
// EUR: 1 EUR = 100 minor (cents) ~ 0.92 EUR per USD
// UZS: 1 UZS = 100 minor (tiyin) ~ 12,800 UZS per USD
const RATE_TO_USD_MICRO: Record<CurrencyCode, bigint> = {
  USD: 1_000_000n,
  EUR: 1_086_957n, // 1 / 0.92
  UZS: 78n, // 1 / 12800 ~= 0.000078125
};

const RATE_FROM_USD_MICRO: Record<CurrencyCode, bigint> = {
  USD: 1_000_000n,
  EUR: 920_000n,
  UZS: 12_800_000_000n, // 12,800 UZS per 1 USD (minor unit to minor unit)
};

export function convertMinorAmount(
  amountMinor: number,
  from: CurrencyCode,
  to: CurrencyCode,
): number {
  if (!Number.isInteger(amountMinor) || amountMinor < 0) {
    throw new Error('Amount must be a non-negative integer in minor units.');
  }
  if (from === to || amountMinor === 0) return amountMinor;

  const amt = BigInt(amountMinor);
  const usdMicro = amt * RATE_TO_USD_MICRO[from];
  const converted = (usdMicro * RATE_FROM_USD_MICRO[to]) / 1_000_000_000_000n;

  // Round UZS totals to clean 100-UZS (10_000 tiyin) increments for regional checkout clarity
  if (to === 'UZS') {
    const step = 10_000n;
    const rounded = ((converted + step / 2n) / step) * step;
    return Number(rounded);
  }
  return Number(converted);
}

export function calculateRegistrationPrice(input: PriceCalculationInput): PriceBreakdown {
  const {
    baseFeeMinor,
    sourceCurrency,
    targetCurrency,
    tier,
    earlyBirdDiscountPct = 0,
    couponDiscountPct = 0,
    commissionPct,
  } = input;

  if (!Number.isInteger(baseFeeMinor) || baseFeeMinor < 0) {
    throw new Error('Base fee must be a non-negative integer.');
  }
  if (commissionPct < 0 || commissionPct > 50 || !Number.isFinite(commissionPct)) {
    throw new Error('Platform commission must be between 0% and 50%.');
  }

  const clampedEarlyBird = Math.max(0, Math.min(80, Math.round(earlyBirdDiscountPct)));
  const clampedCoupon = Math.max(0, Math.min(100, Math.round(couponDiscountPct)));
  const clampedCommission = Math.max(0, Math.min(50, Math.round(commissionPct)));

  const baseAmountMinor = convertMinorAmount(baseFeeMinor, sourceCurrency, targetCurrency);

  // Tier adjustment: VIP is +50% (adds mentor office hours + fast-track judging slot),
  // EARLY_BIRD subtracts earlyBirdDiscountPct.
  let tierAdjustmentMinor = 0;
  if (tier === 'VIP' && baseAmountMinor > 0) {
    tierAdjustmentMinor = Math.floor((baseAmountMinor * 50) / 100);
  } else if (tier === 'EARLY_BIRD' && baseAmountMinor > 0 && clampedEarlyBird > 0) {
    tierAdjustmentMinor = -Math.floor((baseAmountMinor * clampedEarlyBird) / 100);
  }

  const subtotalMinor = Math.max(0, baseAmountMinor + tierAdjustmentMinor);
  const discountMinor = Math.floor((subtotalMinor * clampedCoupon) / 100);
  const totalAmountMinor = Math.max(0, subtotalMinor - discountMinor);

  const commissionMinor =
    totalAmountMinor === 0 ? 0 : Math.floor((totalAmountMinor * clampedCommission) / 100);
  const netOrganizerMinor = Math.max(0, totalAmountMinor - commissionMinor);

  return {
    currency: targetCurrency,
    baseAmountMinor,
    tierAdjustmentMinor,
    subtotalMinor,
    discountMinor,
    totalAmountMinor,
    commissionMinor,
    netOrganizerMinor,
    isFree: totalAmountMinor === 0,
  };
}

export function formatMoney(amountMinor: number, currency: CurrencyCode): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.round(amountMinor) : 0;
  if (currency === 'UZS') {
    const whole = Math.round(safeMinor / 100);
    return `${whole.toLocaleString('en-US').replace(/,/g, ' ')} UZS`;
  }
  const major = (safeMinor / 100).toFixed(2);
  const [intPart, decPart] = major.split('.');
  const formattedInt = Number(intPart).toLocaleString('en-US');
  if (currency === 'EUR') return `€${formattedInt}.${decPart}`;
  return `$${formattedInt}.${decPart}`;
}

export function generateInvoiceNumber(prefix = 'HA', seqDate = new Date()): string {
  const y = seqDate.getUTCFullYear();
  const m = String(seqDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(seqDate.getUTCDate()).padStart(2, '0');
  const suffix = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${y}${m}${d}-${suffix}`;
}

export function calculateWeightedEvaluationScore(criteria: {
  innovation: number;
  technical: number;
  ux: number;
  impact: number;
}): number {
  const clamp = (v: number) => Math.max(0, Math.min(25, Number.isFinite(v) ? v : 0));
  const total =
    clamp(criteria.innovation) +
    clamp(criteria.technical) +
    clamp(criteria.ux) +
    clamp(criteria.impact);
  return Math.round(total * 10) / 10;
}

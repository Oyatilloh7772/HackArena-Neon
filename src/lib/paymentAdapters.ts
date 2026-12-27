import crypto from 'node:crypto';
import type { CurrencyCode } from './pricing.ts';

export type PaymentProvider = 'GLOBAL_PAY' | 'STRIPE' | 'PAYPAL' | 'CLICK' | 'PAYME' | 'UZUM';
export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED'
  | 'CANCELLED';

export interface ProviderDescriptor {
  id: PaymentProvider;
  name: string;
  region: string;
  currencies: CurrencyCode[];
  description: string;
  envKeysRequired: string[];
  planned?: boolean;
}

// Payment provider descriptors — zero hardcoded URLs, keys, or fabricated credentials.
export const PAYMENT_PROVIDERS: ProviderDescriptor[] = [
  {
    id: 'GLOBAL_PAY',
    name: 'Global Pay',
    region: 'International & Uzbekistan',
    currencies: ['UZS', 'USD', 'EUR'],
    description: 'Centralized platform merchant gateway (official API contract required)',
    envKeysRequired: ['GLOBAL_PAY_MERCHANT_ID', 'GLOBAL_PAY_SECRET_KEY', 'GLOBAL_PAY_WEBHOOK_SECRET'],
    planned: true,
  },
  {
    id: 'CLICK',
    name: 'Click',
    region: 'Uzbekistan',
    currencies: ['UZS'],
    description: 'Uzcard & Humo instant merchant checkout',
    envKeysRequired: ['CLICK_MERCHANT_ID', 'CLICK_SERVICE_ID', 'CLICK_SECRET_KEY'],
  },
  {
    id: 'PAYME',
    name: 'Payme',
    region: 'Uzbekistan',
    currencies: ['UZS'],
    description: 'Payme Merchant JSON-RPC API checkout',
    envKeysRequired: ['PAYME_MERCHANT_ID', 'PAYME_KEY'],
  },
  {
    id: 'UZUM',
    name: 'Uzum Bank',
    region: 'Uzbekistan',
    currencies: ['UZS'],
    description: 'Uzum Bank merchant gateway integration',
    envKeysRequired: ['UZUM_MERCHANT_ID', 'UZUM_SECRET_KEY'],
  },
  {
    id: 'STRIPE',
    name: 'Stripe',
    region: 'Global',
    currencies: ['USD', 'EUR'],
    description: 'International cards, Apple Pay, Google Pay',
    envKeysRequired: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'],
  },
  {
    id: 'PAYPAL',
    name: 'PayPal',
    region: 'Global',
    currencies: ['USD', 'EUR'],
    description: 'PayPal balance & cross-border checkout',
    envKeysRequired: ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET'],
  },
];

export function buildIdempotencyKey(
  userId: string,
  hackathonId: string,
  tier: string,
  participationType: string,
  couponCode?: string,
): string {
  const raw = `${userId}:${hackathonId}:${tier}:${participationType}:${(couponCode || '').toUpperCase()}`;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

export function signHmacWebhookPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

export function verifyHmacWebhookSignature(
  payload: string,
  signatureHeader: string | undefined,
  secret: string,
): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = signHmacWebhookPayload(payload, secret);
  const cleanSig = signatureHeader.replace(/^sha256=/i, '').trim();
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(cleanSig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyClickSignature(params: {
  clickTransId: string;
  serviceId: string;
  secretKey: string;
  merchantTransId: string;
  merchantPrepareId?: string;
  amount: string;
  action: string;
  signTime: string;
  receivedSign: string;
}): boolean {
  const preparePart = params.action === '1' ? params.merchantPrepareId || '' : '';
  const source =
    `${params.clickTransId}${params.serviceId}${params.secretKey}` +
    `${params.merchantTransId}${preparePart}${params.amount}${params.action}${params.signTime}`;
  const digest = crypto.createHash('md5').update(source, 'utf8').digest('hex');
  const a = Buffer.from(digest.toLowerCase(), 'utf8');
  const b = Buffer.from((params.receivedSign || '').toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const ALLOWED_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ['PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELLED'],
  PROCESSING: ['SUCCEEDED', 'FAILED', 'CANCELLED'],
  SUCCEEDED: ['PARTIALLY_REFUNDED', 'REFUNDED'],
  FAILED: ['PENDING'],
  PARTIALLY_REFUNDED: ['REFUNDED'],
  REFUNDED: [],
  CANCELLED: [],
};

export function canTransitionPaymentStatus(from: PaymentStatus, to: PaymentStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

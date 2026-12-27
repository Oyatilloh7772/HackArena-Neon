import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  DEFAULT_PLATFORM_COMMISSION_PCT,
  calculateRegistrationPrice,
  generateInvoiceNumber,
  type CurrencyCode,
} from './src/lib/pricing.ts';
import {
  PAYMENT_PROVIDERS,
  buildIdempotencyKey,
  canTransitionPaymentStatus,
  verifyClickSignature,
  verifyHmacWebhookSignature,
  type PaymentProvider,
  type PaymentStatus,
} from './src/lib/paymentAdapters.ts';

import { registerDomainRoutes } from './server/routes.ts';
import { getCallerRole, getFirebaseAdmin } from './server/firebaseAdmin.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Load Firebase Project ID from existing config file (never modify it)
let FIREBASE_PROJECT_ID = '';
try {
  const rawCfg = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
  const parsed = JSON.parse(rawCfg) as { projectId?: string };
  FIREBASE_PROJECT_ID = parsed.projectId || '';
} catch {
  console.warn('Could not read firebase-applet-config.json projectId');
}

// Ephemeral in-memory fallback when SANDBOX_WEBHOOK_SECRET is unset
const SANDBOX_WEBHOOK_SECRET =
  process.env.SANDBOX_WEBHOOK_SECRET || crypto.randomBytes(32).toString('hex');

// Cached Google x509 public certs for IAM-free Firebase ID token verification
let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  const res = await fetch(
    'https://www.googleapis.com/service_accounts/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!res.ok) throw new Error('Failed to fetch Firebase public certificates');
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = (maxAgeMatch ? Number(maxAgeMatch[1]) : 3600) * 1000;
  cachedCerts = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}

interface VerifiedTokenPayload {
  sub: string;
  uid: string;
  email?: string;
  email_verified?: boolean;
  aud: string;
  iss: string;
  exp: number;
  iat: number;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedTokenPayload> {
  if (!FIREBASE_PROJECT_ID) throw new Error('Missing Firebase project ID');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');

  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid token header');

  const certs = await getFirebasePublicCerts();
  const cert = certs[header.kid];
  if (!cert) throw new Error('Unknown token signing key');

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  const valid = verifier.verify(cert, Buffer.from(parts[2], 'base64url'));
  if (!valid) throw new Error('Invalid token signature');

  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as VerifiedTokenPayload;
  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) throw new Error('Invalid audience');
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Invalid issuer');
  }
  if (!payload.sub || payload.exp < nowSec || payload.iat > nowSec + 300) {
    throw new Error('Expired or invalid token timestamps');
  }
  payload.uid = payload.sub;
  return payload;
}

type AuthedRequest = express.Request & { rawBody?: string; firebaseUser?: VerifiedTokenPayload };

async function requireFirebaseAuth(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
  const header = req.header('authorization') || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication token required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    req.firebaseUser = await verifyFirebaseIdToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

const app = express();
app.set('trust proxy', 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(
  express.json({
    limit: '1mb',
    verify: (req: AuthedRequest, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  }),
);

// Lightweight in-memory rate limiter for API routes (per IP per minute)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
app.use('/api', (req, res, next) => {
  const key = req.ip || 'local';
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  bucket.count += 1;
  if (bucket.count > 120) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    return;
  }
  next();
});

const processedWebhookEvents = new Map<string, { processedAt: string; status: PaymentStatus }>();

function getServerPaymentConfig() {
  const rawMode = (process.env.PAYMENT_MODE || 'test').trim().toLowerCase();
  const paymentMode: 'test' | 'live' = rawMode === 'live' ? 'live' : 'test';
  const paymentsEnabled = (process.env.PAYMENTS_ENABLED || 'false').trim().toLowerCase() === 'true';
  const rawPct = Number(process.env.PLATFORM_COMMISSION_PERCENT ?? DEFAULT_PLATFORM_COMMISSION_PCT);
  const commissionPct =
    Number.isFinite(rawPct) && rawPct >= 0 && rawPct <= 50
      ? Math.round(rawPct)
      : DEFAULT_PLATFORM_COMMISSION_PCT;
  return { paymentMode, paymentsEnabled, commissionPct };
}

function getProviderConfigStatus(providerId: PaymentProvider): {
  mode: 'LIVE' | 'UNCONFIGURED';
  configured: boolean;
} {
  const desc = PAYMENT_PROVIDERS.find((p) => p.id === providerId);
  if (!desc) return { mode: 'UNCONFIGURED', configured: false };
  const configured = desc.envKeysRequired.every((key) => Boolean(process.env[key]?.trim()));
  return { mode: configured ? 'LIVE' : 'UNCONFIGURED', configured };
}

// GET /api/health
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// GET /api/payments/providers — Honest live/unconfigured status (no secret leakage)
app.get('/api/payments/providers', (_req, res) => {
  const cfg = getServerPaymentConfig();
  const providers = PAYMENT_PROVIDERS.map((p) => {
    const status = getProviderConfigStatus(p.id);
    return {
      id: p.id,
      name: p.name,
      region: p.region,
      currencies: p.currencies,
      description: p.description,
      planned: Boolean(p.planned),
      mode: status.mode,
      configured: cfg.paymentsEnabled && status.configured,
    };
  });
  res.json({
    paymentMode: cfg.paymentMode,
    paymentsEnabled: cfg.paymentsEnabled,
    commissionPct: cfg.commissionPct,
    providers,
  });
});

const calculateSchema = z.object({
  baseFeeMinor: z.number().int().min(0).max(500_000_000),
  sourceCurrency: z.enum(['USD', 'UZS', 'EUR']),
  targetCurrency: z.enum(['USD', 'UZS', 'EUR']),
  tier: z.enum(['STANDARD', 'EARLY_BIRD', 'VIP']),
  earlyBirdDiscountPct: z.number().int().min(0).max(80).optional(),
  couponDiscountPct: z.number().int().min(0).max(100).optional(),
  commissionPct: z.number().int().min(0).max(50).optional(),
  eventType: z.enum(['HACKATHON', 'VOLUNTEERING']).optional(),
});

app.post('/api/payments/calculate', (req, res) => {
  const parsed = calculateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pricing parameters' });
    return;
  }
  const serverCfg = getServerPaymentConfig();
  const {
    baseFeeMinor,
    sourceCurrency,
    targetCurrency,
    tier,
    earlyBirdDiscountPct,
    couponDiscountPct,
    eventType,
  } = parsed.data;

  // Always use authoritative server commission setting (default 4%, 0% for free/volunteering)
  const breakdown = calculateRegistrationPrice({
    baseFeeMinor,
    sourceCurrency: sourceCurrency as CurrencyCode,
    targetCurrency: targetCurrency as CurrencyCode,
    tier,
    earlyBirdDiscountPct,
    couponDiscountPct: couponDiscountPct || 0,
    commissionPct: serverCfg.commissionPct,
    eventType: eventType || 'HACKATHON',
  });

  res.json({ breakdown, commissionPct: serverCfg.commissionPct, paymentMode: serverCfg.paymentMode });
});

const checkoutSchema = z.object({
  hackathonId: z.string().min(1).max(128),
  baseFeeMinor: z.number().int().min(0).max(500_000_000),
  sourceCurrency: z.enum(['USD', 'UZS', 'EUR']),
  targetCurrency: z.enum(['USD', 'UZS', 'EUR']),
  tier: z.enum(['STANDARD', 'EARLY_BIRD', 'VIP']),
  participationType: z.enum(['INDIVIDUAL', 'TEAM']),
  earlyBirdDiscountPct: z.number().int().min(0).max(80).optional(),
  couponCode: z.string().max(40).optional(),
  provider: z.enum(['GLOBAL_PAY', 'STRIPE', 'PAYPAL', 'CLICK', 'PAYME', 'UZUM']),
  eventType: z.enum(['HACKATHON', 'VOLUNTEERING']).optional(),
});

// POST /api/payments/checkout — Refuses to fake paid checkout when payments are disabled or provider is unconfigured
app.post('/api/payments/checkout', requireFirebaseAuth, (req: AuthedRequest, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid checkout request' });
    return;
  }
  const serverCfg = getServerPaymentConfig();
  const data = parsed.data;
  const breakdown = calculateRegistrationPrice({
    baseFeeMinor: data.baseFeeMinor,
    sourceCurrency: data.sourceCurrency,
    targetCurrency: data.targetCurrency,
    tier: data.tier,
    earlyBirdDiscountPct: data.earlyBirdDiscountPct,
    couponDiscountPct: 0,
    commissionPct: serverCfg.commissionPct,
    eventType: data.eventType || 'HACKATHON',
  });

  const idempotencyKey = buildIdempotencyKey(
    req.firebaseUser!.uid,
    data.hackathonId,
    data.tier,
    data.participationType,
    data.couponCode,
  );
  const invoiceNumber = generateInvoiceNumber('HA');

  if (breakdown.isFree) {
    res.status(200).json({
      mode: 'FREE',
      provider: 'FREE',
      invoiceNumber,
      idempotencyKey,
      breakdown,
    });
    return;
  }

  if (!serverCfg.paymentsEnabled) {
    res.status(503).json({
      error: 'PAYMENTS_DISABLED',
      paymentMode: serverCfg.paymentMode,
      message: 'Онлайн-оплата скоро появится',
    });
    return;
  }

  const providerStatus = getProviderConfigStatus(data.provider);
  if (!providerStatus.configured) {
    res.status(503).json({
      error: 'PROVIDER_UNCONFIGURED',
      provider: data.provider,
      message: `${data.provider} is temporarily unavailable because server credentials are not configured.`,
    });
    return;
  }

  // Real gateway session creation requires merchant API calls with server env keys
  res.status(501).json({
    error: 'GATEWAY_SESSION_PENDING_INTEGRATION',
    provider: data.provider,
    message: `${data.provider} credentials are present, but live redirect checkout requires merchant callback URL configuration.`,
  });
});

// POST /api/payments/webhook/:provider — Signature-verified, idempotent webhook endpoint
app.post('/api/payments/webhook/:provider', (req: AuthedRequest, res) => {
  const rawProvider = String(req.params.provider || '').toUpperCase();
  if (!['GLOBAL_PAY', 'STRIPE', 'PAYPAL', 'CLICK', 'PAYME', 'UZUM'].includes(rawProvider)) {
    res.status(400).json({ error: 'Unsupported payment provider' });
    return;
  }
  const provider = rawProvider as PaymentProvider;

  if (provider === 'CLICK' && req.body?.click_trans_id) {
    const clickSecret = process.env.CLICK_SECRET_KEY || SANDBOX_WEBHOOK_SECRET;
    const valid = verifyClickSignature({
      clickTransId: String(req.body.click_trans_id || ''),
      serviceId: String(req.body.service_id || ''),
      secretKey: clickSecret,
      merchantTransId: String(req.body.merchant_trans_id || ''),
      merchantPrepareId: String(req.body.merchant_prepare_id || ''),
      amount: String(req.body.amount || ''),
      action: String(req.body.action || '0'),
      signTime: String(req.body.sign_time || ''),
      receivedSign: String(req.body.sign_string || ''),
    });
    if (!valid) {
      res.status(401).json({ error: -1, error_note: 'SIGN CHECK FAILED!' });
      return;
    }
    res.json({ error: 0, error_note: 'Success', merchant_confirm_id: req.body.merchant_trans_id });
    return;
  }

  const signature = req.header('x-hackarena-signature') || req.header('stripe-signature');
  const secret =
    (provider === 'STRIPE' && process.env.STRIPE_WEBHOOK_SECRET) || SANDBOX_WEBHOOK_SECRET;

  const rawBody = req.rawBody || JSON.stringify(req.body || {});
  if (!verifyHmacWebhookSignature(rawBody, signature, secret)) {
    res.status(401).json({ error: 'Invalid webhook signature' });
    return;
  }

  const eventId = String(req.body?.eventId || '');
  if (!eventId) {
    res.status(400).json({ error: 'Missing eventId' });
    return;
  }
  const existing = processedWebhookEvents.get(eventId);
  if (existing) {
    res.json({ accepted: true, duplicate: true, eventId, status: existing.status });
    return;
  }
  const targetStatus = String(req.body?.status || 'SUCCEEDED').toUpperCase() as PaymentStatus;
  if (!canTransitionPaymentStatus('PENDING', targetStatus) && targetStatus !== 'REFUNDED') {
    res.status(409).json({ error: 'Invalid payment status transition' });
    return;
  }
  processedWebhookEvents.set(eventId, {
    processedAt: new Date().toISOString(),
    status: targetStatus,
  });
  res.json({ accepted: true, duplicate: false, eventId, provider, verifiedStatus: targetStatus });
});

// POST /api/payments/refund — Protected by Firebase ID token, Admin role, & provider config
app.post('/api/payments/refund', requireFirebaseAuth, async (req: AuthedRequest, res) => {
  const schema = z.object({
    paymentId: z.string().min(1).max(128),
    provider: z.enum(['GLOBAL_PAY', 'STRIPE', 'PAYPAL', 'CLICK', 'PAYME', 'UZUM']),
    currentStatus: z.enum([
      'PENDING',
      'PROCESSING',
      'SUCCEEDED',
      'FAILED',
      'REFUNDED',
      'PARTIALLY_REFUNDED',
      'CANCELLED',
    ]),
    refundType: z.enum(['FULL', 'PARTIAL']).default('FULL'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid refund request' });
    return;
  }

  const admin = getFirebaseAdmin();
  if (!admin.configured || !admin.db) {
    res.status(503).json({
      error: 'ADMIN_SDK_UNCONFIGURED',
      message: 'FIREBASE_SERVICE_ACCOUNT_JSON is required to verify admin privileges for refunds.',
    });
    return;
  }
  const roleInfo = await getCallerRole(
    admin.db,
    req.firebaseUser!.uid,
    req.firebaseUser!.email,
    req.firebaseUser!.email_verified,
  );
  if (!roleInfo.isAdmin) {
    res.status(403).json({ error: 'FORBIDDEN', message: 'Admin privileges required.' });
    return;
  }

  const providerStatus = getProviderConfigStatus(parsed.data.provider);
  if (!providerStatus.configured) {
    res.status(503).json({
      error: 'PROVIDER_UNCONFIGURED',
      message: `${parsed.data.provider} is not configured on the server.`,
    });
    return;
  }
  const nextStatus: PaymentStatus =
    parsed.data.refundType === 'PARTIAL' ? 'PARTIALLY_REFUNDED' : 'REFUNDED';
  if (!canTransitionPaymentStatus(parsed.data.currentStatus, nextStatus)) {
    res.status(409).json({ error: 'INVALID_STATUS_TRANSITION' });
    return;
  }
  res.json({
    ok: true,
    paymentId: parsed.data.paymentId,
    status: nextStatus,
    requestedBy: req.firebaseUser!.uid,
    refundRef: `rfnd_${crypto.randomBytes(6).toString('hex')}`,
    processedAt: new Date().toISOString(),
  });
});

// Register atomic capacity limiting & international certificates API routes
registerDomainRoutes(app, requireFirebaseAuth);

// Mount Vite in dev or serve built SPA in production
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HackArena server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HackArena server:', err);
  process.exit(1);
});

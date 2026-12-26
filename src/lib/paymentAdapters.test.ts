import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  buildIdempotencyKey,
  canTransitionPaymentStatus,
  signHmacWebhookPayload,
  verifyClickSignature,
  verifyHmacWebhookSignature,
} from './paymentAdapters';

test('idempotency key is deterministic for identical checkout tuple', () => {
  const k1 = buildIdempotencyKey('u1', 'h1', 'STANDARD', 'INDIVIDUAL', 'EARLY20');
  const k2 = buildIdempotencyKey('u1', 'h1', 'STANDARD', 'INDIVIDUAL', 'early20');
  const k3 = buildIdempotencyKey('u1', 'h1', 'VIP', 'INDIVIDUAL', 'early20');
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test('HMAC webhook signature verification accepts valid signature and rejects tampered body', () => {
  const secret = 'test-webhook-secret';
  const payload = JSON.stringify({ eventId: 'evt_1', status: 'SUCCEEDED', amountMinor: 4900 });
  const sig = signHmacWebhookPayload(payload, secret);

  assert.equal(verifyHmacWebhookSignature(payload, sig, secret), true);
  assert.equal(verifyHmacWebhookSignature(payload, `sha256=${sig}`, secret), true);
  assert.equal(verifyHmacWebhookSignature(payload + ' ', sig, secret), false);
  assert.equal(verifyHmacWebhookSignature(payload, 'deadbeef', secret), false);
});

test('Click MD5 protocol signature check validates prepare action', () => {
  const secretKey = 'click-secret';
  const clickTransId = '99123';
  const serviceId = '4455';
  const merchantTransId = 'HA-2026-001';
  const amount = '128000';
  const action = '0';
  const signTime = '2026-12-25 10:00:00';
  const validSign = crypto
    .createHash('md5')
    .update(`${clickTransId}${serviceId}${secretKey}${merchantTransId}${amount}${action}${signTime}`)
    .digest('hex');

  assert.equal(
    verifyClickSignature({
      clickTransId,
      serviceId,
      secretKey,
      merchantTransId,
      amount,
      action,
      signTime,
      receivedSign: validSign,
    }),
    true,
  );
  assert.equal(
    verifyClickSignature({
      clickTransId,
      serviceId,
      secretKey,
      merchantTransId,
      amount: '1', // tampered amount
      action,
      signTime,
      receivedSign: validSign,
    }),
    false,
  );
});

test('payment status state machine prevents double-refunds and terminal regressions', () => {
  assert.equal(canTransitionPaymentStatus('PENDING', 'SUCCEEDED'), true);
  assert.equal(canTransitionPaymentStatus('SUCCEEDED', 'REFUNDED'), true);
  assert.equal(canTransitionPaymentStatus('REFUNDED', 'SUCCEEDED'), false);
  assert.equal(canTransitionPaymentStatus('REFUNDED', 'REFUNDED'), false);
  assert.equal(canTransitionPaymentStatus('CANCELLED', 'SUCCEEDED'), false);
});

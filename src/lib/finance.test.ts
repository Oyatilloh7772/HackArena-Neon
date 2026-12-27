import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFinanceTimeSeries,
  canRequestPayout,
  canTransitionPayoutStatus,
  computeOrganizerBalance,
  validatePayoutTransitionPayload,
} from './finance';

test('computeOrganizerBalance strictly isolates TEST and LIVE modes', () => {
  const payments = [
    { currency: 'UZS' as const, grossMinor: 10_000_000, commissionMinor: 400_000, netMinor: 9_600_000, status: 'SUCCEEDED', mode: 'TEST' },
    { currency: 'UZS' as const, grossMinor: 20_000_000, commissionMinor: 800_000, netMinor: 19_200_000, status: 'SUCCEEDED', mode: 'LIVE' },
    { currency: 'UZS' as const, grossMinor: 5_000_000, commissionMinor: 200_000, netMinor: 4_800_000, status: 'PENDING', mode: 'TEST' },
  ];
  const payouts = [
    { currency: 'UZS' as const, amountMinor: 3_000_000, status: 'PENDING', mode: 'TEST' },
    { currency: 'UZS' as const, amountMinor: 10_000_000, status: 'PAID', mode: 'LIVE' },
  ];

  const testBal = computeOrganizerBalance({ payments, payouts, currency: 'UZS', mode: 'TEST' });
  assert.equal(testBal.grossMinor, 10_000_000);
  assert.equal(testBal.commissionMinor, 400_000);
  assert.equal(testBal.netEarnedMinor, 9_600_000);
  assert.equal(testBal.pendingConfirmationMinor, 4_800_000);
  assert.equal(testBal.reservedForPayoutMinor, 3_000_000);
  assert.equal(testBal.paidOutMinor, 0);
  assert.equal(testBal.availableMinor, 6_600_000);

  const liveBal = computeOrganizerBalance({ payments, payouts, currency: 'UZS', mode: 'LIVE' });
  assert.equal(liveBal.grossMinor, 20_000_000);
  assert.equal(liveBal.paidOutMinor, 10_000_000);
  assert.equal(liveBal.availableMinor, 9_200_000);
});

test('rejected and cancelled payouts release reserved funds back to available balance', () => {
  const payments = [
    { currency: 'USD' as const, grossMinor: 10000, commissionMinor: 400, netMinor: 9600, status: 'SUCCEEDED', mode: 'TEST' },
  ];
  const payouts = [
    { currency: 'USD' as const, amountMinor: 5000, status: 'REJECTED', mode: 'TEST' },
    { currency: 'USD' as const, amountMinor: 2000, status: 'CANCELLED', mode: 'TEST' },
    { currency: 'USD' as const, amountMinor: 1600, status: 'APPROVED', mode: 'TEST' },
  ];

  const bal = computeOrganizerBalance({ payments, payouts, currency: 'USD', mode: 'TEST' });
  assert.equal(bal.reservedForPayoutMinor, 1600);
  assert.equal(bal.availableMinor, 8000);
});

test('canRequestPayout prevents zero, negative, non-integer, and over-balance withdrawals', () => {
  assert.deepEqual(canRequestPayout({ availableMinor: 5000, requestedMinor: 0 }), {
    ok: false,
    error: 'INVALID_AMOUNT',
  });
  assert.deepEqual(canRequestPayout({ availableMinor: 5000, requestedMinor: -100 }), {
    ok: false,
    error: 'INVALID_AMOUNT',
  });
  assert.deepEqual(canRequestPayout({ availableMinor: 5000, requestedMinor: 5001 }), {
    ok: false,
    error: 'INSUFFICIENT_BALANCE',
  });
  assert.deepEqual(canRequestPayout({ availableMinor: 5000, requestedMinor: 5000 }), {
    ok: true,
  });
});

test('payout status transitions and required confirmation payloads are enforced', () => {
  assert.equal(canTransitionPayoutStatus('PENDING', 'APPROVED'), true);
  assert.equal(canTransitionPayoutStatus('PENDING', 'PAID'), false);
  assert.equal(canTransitionPayoutStatus('APPROVED', 'PROCESSING'), true);
  assert.equal(canTransitionPayoutStatus('PROCESSING', 'PAID'), true);
  assert.equal(canTransitionPayoutStatus('PAID', 'REJECTED'), false);

  assert.deepEqual(validatePayoutTransitionPayload({ to: 'PAID', transactionNumber: '' }), {
    ok: false,
    error: 'TRANSACTION_NUMBER_REQUIRED',
  });
  assert.deepEqual(validatePayoutTransitionPayload({ to: 'PAID', transactionNumber: 'TX-9981' }), {
    ok: true,
  });
  assert.deepEqual(validatePayoutTransitionPayload({ to: 'REJECTED', rejectionReason: '  ' }), {
    ok: false,
    error: 'REJECTION_REASON_REQUIRED',
  });
  assert.deepEqual(validatePayoutTransitionPayload({ to: 'REJECTED', rejectionReason: 'Invalid account' }), {
    ok: true,
  });
});

test('buildFinanceTimeSeries aggregates day, week, month, and year buckets cleanly', () => {
  const sample = [
    { createdAt: '2027-03-10T10:00:00.000Z', currency: 'UZS' as const, grossMinor: 10_000_000, commissionMinor: 400_000, status: 'SUCCEEDED', mode: 'TEST' },
    { createdAt: '2027-03-10T15:00:00.000Z', currency: 'UZS' as const, grossMinor: 5_000_000, commissionMinor: 200_000, status: 'SUCCEEDED', mode: 'TEST' },
    { createdAt: '2027-04-02T12:00:00.000Z', currency: 'UZS' as const, grossMinor: 10_000_000, commissionMinor: 400_000, status: 'SUCCEEDED', mode: 'TEST' },
    { createdAt: '2027-04-02T12:00:00.000Z', currency: 'UZS' as const, grossMinor: 9_900_000, commissionMinor: 396_000, status: 'SUCCEEDED', mode: 'LIVE' },
  ];

  const byDay = buildFinanceTimeSeries(sample, 'day', 'UZS', 'TEST');
  assert.equal(byDay.length, 2);
  assert.deepEqual(byDay[0], { bucket: '2027-03-10', gross: 150000, commission: 6000, net: 144000 });

  const byMonth = buildFinanceTimeSeries(sample, 'month', 'UZS', 'TEST');
  assert.equal(byMonth.length, 2);
  assert.equal(byMonth[1].bucket, '2027-04');

  const byYear = buildFinanceTimeSeries(sample, 'year', 'UZS', 'TEST');
  assert.equal(byYear.length, 1);
  assert.deepEqual(byYear[0], { bucket: '2027', gross: 250000, commission: 10000, net: 240000 });

  const byWeek = buildFinanceTimeSeries(sample, 'week', 'UZS', 'TEST');
  assert.equal(byWeek.length, 2);
  assert.match(byWeek[0].bucket, /^2027-W\d{2}$/);
});

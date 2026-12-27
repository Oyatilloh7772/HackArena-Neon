import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PLATFORM_COMMISSION_PCT,
  calculateRegistrationPrice,
  calculateWeightedEvaluationScore,
  convertMinorAmount,
  formatMoney,
} from './pricing';

test('USD standard registration calculates commission and net earnings with integer math', () => {
  const result = calculateRegistrationPrice({
    baseFeeMinor: 4900, // $49.00
    sourceCurrency: 'USD',
    targetCurrency: 'USD',
    tier: 'STANDARD',
    commissionPct: 10,
  });
  assert.equal(result.totalAmountMinor, 4900);
  assert.equal(result.commissionMinor, 490);
  assert.equal(result.netOrganizerMinor, 4410);
  assert.equal(result.isFree, false);
});

test('default platform commission is 4% and 100 000 UZS splits into 4 000 UZS / 96 000 UZS', () => {
  assert.equal(DEFAULT_PLATFORM_COMMISSION_PCT, 4);
  const result = calculateRegistrationPrice({
    baseFeeMinor: 10_000_000, // 100 000 UZS in tiyin
    sourceCurrency: 'UZS',
    targetCurrency: 'UZS',
    tier: 'STANDARD',
  });
  assert.equal(result.totalAmountMinor, 10_000_000);
  assert.equal(result.commissionPctApplied, 4);
  assert.equal(result.commissionMinor, 400_000); // 4 000 UZS
  assert.equal(result.netOrganizerMinor, 9_600_000); // 96 000 UZS
  assert.equal(formatMoney(result.commissionMinor, 'UZS'), '4 000 UZS');
  assert.equal(formatMoney(result.netOrganizerMinor, 'UZS'), '96 000 UZS');
});

test('volunteering events are always free with 0% commission even if fee or commissionPct passed', () => {
  const result = calculateRegistrationPrice({
    baseFeeMinor: 10_000_000,
    sourceCurrency: 'UZS',
    targetCurrency: 'UZS',
    tier: 'VIP',
    commissionPct: 4,
    eventType: 'VOLUNTEERING',
  });
  assert.equal(result.isFree, true);
  assert.equal(result.totalAmountMinor, 0);
  assert.equal(result.commissionPctApplied, 0);
  assert.equal(result.commissionMinor, 0);
  assert.equal(result.netOrganizerMinor, 0);
});

test('free hackathon applies 0% commission', () => {
  const result = calculateRegistrationPrice({
    baseFeeMinor: 0,
    sourceCurrency: 'USD',
    targetCurrency: 'USD',
    tier: 'STANDARD',
  });
  assert.equal(result.isFree, true);
  assert.equal(result.commissionPctApplied, 0);
  assert.equal(result.commissionMinor, 0);
  assert.equal(result.netOrganizerMinor, 0);
});

test('EARLY_BIRD tier and coupon discount stack accurately without negative totals', () => {
  const result = calculateRegistrationPrice({
    baseFeeMinor: 10000, // $100.00
    sourceCurrency: 'USD',
    targetCurrency: 'USD',
    tier: 'EARLY_BIRD',
    earlyBirdDiscountPct: 20, // -$20.00 => $80.00
    couponDiscountPct: 25, // -$20.00 => $60.00
    commissionPct: 12,
  });
  assert.equal(result.tierAdjustmentMinor, -2000);
  assert.equal(result.subtotalMinor, 8000);
  assert.equal(result.discountMinor, 2000);
  assert.equal(result.totalAmountMinor, 6000);
  assert.equal(result.commissionMinor, 720);
  assert.equal(result.netOrganizerMinor, 5280);
});

test('100% coupon yields zero fee and zero commission', () => {
  const result = calculateRegistrationPrice({
    baseFeeMinor: 5000,
    sourceCurrency: 'USD',
    targetCurrency: 'USD',
    tier: 'STANDARD',
    couponDiscountPct: 100,
    commissionPct: 10,
  });
  assert.equal(result.totalAmountMinor, 0);
  assert.equal(result.commissionMinor, 0);
  assert.equal(result.netOrganizerMinor, 0);
  assert.equal(result.isFree, true);
});

test('VIP tier adds 50% surcharge before coupon discount', () => {
  const result = calculateRegistrationPrice({
    baseFeeMinor: 8000,
    sourceCurrency: 'USD',
    targetCurrency: 'USD',
    tier: 'VIP',
    commissionPct: 10,
  });
  assert.equal(result.tierAdjustmentMinor, 4000);
  assert.equal(result.totalAmountMinor, 12000);
  assert.equal(result.commissionMinor, 1200);
  assert.equal(result.netOrganizerMinor, 10800);
});

test('currency conversion USD -> UZS returns integer minor units rounded cleanly', () => {
  const uzsMinor = convertMinorAmount(1000, 'USD', 'UZS'); // $10.00 -> ~128,000 UZS
  assert.equal(Number.isInteger(uzsMinor), true);
  assert.equal(uzsMinor > 12_000_000, true);
  assert.equal(uzsMinor % 10_000, 0);
});

test('formatMoney formats USD, EUR, and UZS accurately', () => {
  assert.equal(formatMoney(4900, 'USD'), '$49.00');
  assert.equal(formatMoney(12550, 'EUR'), '€125.50');
  assert.equal(formatMoney(25000000, 'UZS'), '250 000 UZS');
});

test('calculateWeightedEvaluationScore clamps each rubric criterion to 0..25', () => {
  assert.equal(
    calculateWeightedEvaluationScore({ innovation: 24, technical: 22, ux: 20, impact: 23 }),
    89,
  );
  assert.equal(
    calculateWeightedEvaluationScore({ innovation: 50, technical: -5, ux: 25, impact: 25 }),
    75,
  );
});

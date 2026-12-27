import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOLUNTEER_CATEGORIES,
  computeVerifiedVolunteerTotals,
  getVolunteerCategoryLabel,
  validateVolunteerHoursInput,
} from './volunteering';

test('VOLUNTEER_CATEGORIES defines all 10 localized categories', () => {
  assert.equal(VOLUNTEER_CATEGORIES.length, 10);
  for (const cat of VOLUNTEER_CATEGORIES) {
    assert.ok(cat.ru.length > 0);
    assert.ok(cat.en.length > 0);
    assert.ok(cat.uz.length > 0);
  }
});

test('getVolunteerCategoryLabel resolves IDs and localized names', () => {
  assert.equal(getVolunteerCategoryLabel('ECOLOGY', 'ru'), 'Экология');
  assert.equal(getVolunteerCategoryLabel('ECOLOGY', 'en'), 'Ecology');
  assert.equal(getVolunteerCategoryLabel('Экология', 'uz'), 'Ekologiya');
  assert.equal(getVolunteerCategoryLabel(undefined, 'ru'), 'Другое');
});

test('validateVolunteerHoursInput clamps and rejects invalid inputs', () => {
  assert.deepEqual(validateVolunteerHoursInput(-1), { ok: false, sanitized: 0, error: 'INVALID_HOURS' });
  assert.deepEqual(validateVolunteerHoursInput(Number.NaN), { ok: false, sanitized: 0, error: 'INVALID_HOURS' });
  assert.deepEqual(validateVolunteerHoursInput(501), { ok: false, sanitized: 0, error: 'HOURS_LIMIT_EXCEEDED' });
  assert.deepEqual(validateVolunteerHoursInput(12.34), { ok: true, sanitized: 12.3 });
});

test('computeVerifiedVolunteerTotals counts only volunteering events and verified hours', () => {
  const totals = computeVerifiedVolunteerTotals([
    { eventType: 'VOLUNTEERING', status: 'CONFIRMED', attendedVerified: true, verifiedHours: 8.5 },
    { eventType: 'VOLUNTEERING', status: 'CONFIRMED', attendedVerified: true, verifiedHours: 4 },
    { eventType: 'VOLUNTEERING', status: 'PENDING_APPROVAL', attendedVerified: false, verifiedHours: 0 },
    { eventType: 'HACKATHON', status: 'CONFIRMED', attendedVerified: true, verifiedHours: 10 },
  ]);

  assert.deepEqual(totals, {
    totalHours: 12.5,
    completedEvents: 2,
    activeApplications: 3,
  });
});

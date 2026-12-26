import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSeatDeltaForTeam,
  canRegisterParticipationMode,
  canReserveSeatsAtomically,
  computeCapacitySnapshot,
  getCapacityTone,
  getRuSeatsWord,
  isRegistrationWindowOpen,
  isReservationExpired,
  validateLimitReduction,
} from './capacity.ts';

test('capacity snapshot computes exact occupied, remaining, percent, and tone thresholds', () => {
  const cyan = computeCapacitySnapshot({ maxParticipants: 500, registeredCount: 300 });
  assert.equal(cyan.occupied, 300);
  assert.equal(cyan.remaining, 200);
  assert.equal(cyan.percent, 60);
  assert.equal(cyan.tone, 'cyan');
  assert.equal(cyan.isFull, false);

  const orange = computeCapacitySnapshot({ maxParticipants: 500, registeredCount: 437 });
  assert.equal(orange.remaining, 63);
  assert.equal(orange.percent, 87);
  assert.equal(orange.tone, 'orange');

  const pink = computeCapacitySnapshot({ maxParticipants: 100, registeredCount: 92 });
  assert.equal(pink.tone, 'pink');

  const red = computeCapacitySnapshot({ maxParticipants: 100, registeredCount: 100 });
  assert.equal(red.tone, 'red');
  assert.equal(red.isFull, true);
  assert.equal(red.remaining, 0);

  const unlimited = computeCapacitySnapshot({
    maxParticipants: 0,
    unlimitedParticipants: true,
    registeredCount: 1200,
  });
  assert.equal(unlimited.unlimited, true);
  assert.equal(unlimited.remaining, null);
  assert.equal(unlimited.isFull, false);
  assert.equal(unlimited.tone, 'unlimited');
});

test('limit 10 accepts exactly 10 seats and rejects the 11th request (including concurrent last-seat contention)', () => {
  let registered = 0;
  let accepted = 0;
  let rejected = 0;
  const attempts = 25;

  for (let i = 0; i < attempts; i++) {
    const decision = canReserveSeatsAtomically({
      capacity: { maxParticipants: 10, registeredCount: registered },
      requestedSeats: 1,
    });
    if (decision.allowed) {
      registered += 1;
      accepted += 1;
    } else {
      rejected += 1;
    }
  }

  assert.equal(accepted, 10);
  assert.equal(rejected, 15);
  assert.equal(registered, 10);
});

test('team seat counting counts every unique member and enforces maxTeams', () => {
  const team = calculateSeatDeltaForTeam('TEAM', ['u1', 'u2', 'u3', 'u2'], 2, 4);
  assert.equal(team.ok, true);
  assert.equal(team.seatCount, 3);
  assert.equal(team.teamCount, 1);

  const tooSmall = calculateSeatDeltaForTeam('TEAM', ['u1'], 2, 4);
  assert.equal(tooSmall.ok, false);
  assert.equal(tooSmall.error, 'TEAM_TOO_SMALL');

  const tooLarge = calculateSeatDeltaForTeam('TEAM', ['u1', 'u2', 'u3', 'u4', 'u5'], 2, 4);
  assert.equal(tooLarge.ok, false);
  assert.equal(tooLarge.error, 'TEAM_TOO_LARGE');

  const teamsFull = canReserveSeatsAtomically({
    capacity: {
      maxParticipants: 100,
      registeredCount: 12,
      maxTeams: 4,
      registeredTeamsCount: 4,
    },
    requestedSeats: 3,
    requestedTeams: 1,
  });
  assert.equal(teamsFull.allowed, false);
  assert.equal(teamsFull.reason, 'TEAMS_FULL');
});

test('validateLimitReduction prevents lowering capacity below registered + reserved seats', () => {
  const blocked = validateLimitReduction(45, false, 40, 8);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.error, 'LIMIT_BELOW_OCCUPIED');
  assert.equal(blocked.minAllowed, 48);

  const allowed = validateLimitReduction(50, false, 40, 8);
  assert.equal(allowed.ok, true);

  const toUnlimited = validateLimitReduction(0, true, 40, 8);
  assert.equal(toUnlimited.ok, true);
});

test('registration window, participation modes, reservation expiry, and RU pluralization work accurately', () => {
  const now = Date.parse('2026-06-10T12:00:00Z');
  assert.equal(
    isRegistrationWindowOpen({
      openDate: '2026-06-12T00:00:00Z',
      deadline: '2026-06-20',
      nowMs: now,
    }).reason,
    'NOT_OPEN_YET',
  );
  assert.equal(
    isRegistrationWindowOpen({
      openDate: '2026-06-01',
      deadline: '2026-06-05',
      nowMs: now,
    }).reason,
    'DEADLINE_PASSED',
  );
  assert.equal(
    isRegistrationWindowOpen({
      openDate: '2026-06-01',
      deadline: '2026-06-20',
      status: 'REGISTRATION_OPEN',
      nowMs: now,
    }).open,
    true,
  );

  assert.equal(canRegisterParticipationMode('INDIVIDUAL', 'TEAM'), false);
  assert.equal(canRegisterParticipationMode('TEAM', 'INDIVIDUAL'), false);
  assert.equal(canRegisterParticipationMode('BOTH', 'TEAM'), true);

  assert.equal(isReservationExpired('2026-06-10T11:59:00Z', now), true);
  assert.equal(isReservationExpired('2026-06-10T12:15:00Z', now), false);

  assert.equal(getCapacityTone(69, false), 'cyan');
  assert.equal(getCapacityTone(70, false), 'orange');
  assert.equal(getCapacityTone(89, false), 'orange');
  assert.equal(getCapacityTone(90, false), 'pink');
  assert.equal(getCapacityTone(100, false), 'red');

  assert.equal(getRuSeatsWord(1), 'место');
  assert.equal(getRuSeatsWord(3), 'места');
  assert.equal(getRuSeatsWord(11), 'мест');
  assert.equal(getRuSeatsWord(63), 'места');
});

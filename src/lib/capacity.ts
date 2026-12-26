export type CapacityTone = 'cyan' | 'orange' | 'pink' | 'red' | 'unlimited';

export interface CapacityInput {
  maxParticipants: number;
  unlimitedParticipants?: boolean;
  registeredCount: number;
  reservedCount?: number;
  maxTeams?: number;
  registeredTeamsCount?: number;
}

export interface CapacitySnapshot {
  unlimited: boolean;
  occupied: number;
  registeredCount: number;
  reservedCount: number;
  maxParticipants: number;
  remaining: number | null;
  percent: number;
  isFull: boolean;
  teamsFull: boolean;
  tone: CapacityTone;
}

export function getCapacityTone(percent: number, unlimited: boolean): CapacityTone {
  if (unlimited) return 'unlimited';
  if (percent >= 100) return 'red';
  if (percent >= 90) return 'pink';
  if (percent >= 70) return 'orange';
  return 'cyan';
}

export function computeCapacitySnapshot(input: CapacityInput): CapacitySnapshot {
  const registeredCount = Math.max(0, Math.floor(input.registeredCount || 0));
  const reservedCount = Math.max(0, Math.floor(input.reservedCount || 0));
  const occupied = registeredCount + reservedCount;
  const maxParticipants = Math.max(0, Math.floor(input.maxParticipants || 0));
  const unlimited = Boolean(input.unlimitedParticipants) || maxParticipants <= 0;

  const teamsFull =
    typeof input.maxTeams === 'number' &&
    input.maxTeams > 0 &&
    (input.registeredTeamsCount || 0) >= input.maxTeams;

  if (unlimited) {
    return {
      unlimited: true,
      occupied,
      registeredCount,
      reservedCount,
      maxParticipants: 0,
      remaining: null,
      percent: 0,
      isFull: false,
      teamsFull,
      tone: 'unlimited',
    };
  }

  const remaining = Math.max(0, maxParticipants - occupied);
  const rawPct = (occupied / maxParticipants) * 100;
  const percent = Math.min(100, Math.round(rawPct));
  const isFull = remaining === 0;
  const tone = getCapacityTone(rawPct >= 100 ? 100 : percent, false);

  return {
    unlimited: false,
    occupied,
    registeredCount,
    reservedCount,
    maxParticipants,
    remaining,
    percent,
    isFull,
    teamsFull,
    tone,
  };
}

export function validateLimitReduction(
  nextMaxParticipants: number,
  unlimitedParticipants: boolean,
  registeredCount: number,
  reservedCount = 0,
): { ok: boolean; error?: string; minAllowed: number } {
  const occupied = Math.max(0, registeredCount) + Math.max(0, reservedCount);
  if (unlimitedParticipants) return { ok: true, minAllowed: occupied };
  if (!Number.isFinite(nextMaxParticipants) || nextMaxParticipants < 1) {
    return { ok: false, error: 'INVALID_LIMIT', minAllowed: Math.max(1, occupied) };
  }
  if (Math.floor(nextMaxParticipants) < occupied) {
    return { ok: false, error: 'LIMIT_BELOW_OCCUPIED', minAllowed: occupied };
  }
  return { ok: true, minAllowed: occupied };
}

export function canRegisterParticipationMode(
  eventMode: 'INDIVIDUAL' | 'TEAM' | 'BOTH' | undefined,
  requestedType: 'INDIVIDUAL' | 'TEAM',
): boolean {
  const mode = eventMode || 'BOTH';
  if (mode === 'BOTH') return true;
  return mode === requestedType;
}

export function isRegistrationWindowOpen(params: {
  openDate?: string;
  deadline?: string;
  status?: string;
  nowMs?: number;
}): { open: boolean; reason?: 'NOT_OPEN_YET' | 'DEADLINE_PASSED' | 'EVENT_CLOSED' } {
  const now = params.nowMs ?? Date.now();
  if (
    params.status &&
    ['DRAFT', 'PENDING_APPROVAL', 'REGISTRATION_CLOSED', 'COMPLETED', 'CANCELLED'].includes(
      params.status,
    )
  ) {
    return { open: false, reason: 'EVENT_CLOSED' };
  }
  if (params.openDate) {
    const openTs = Date.parse(params.openDate);
    if (!Number.isNaN(openTs) && now < openTs) {
      return { open: false, reason: 'NOT_OPEN_YET' };
    }
  }
  if (params.deadline) {
    const endTs = Date.parse(params.deadline);
    if (!Number.isNaN(endTs) && now > endTs + 86_399_999) {
      return { open: false, reason: 'DEADLINE_PASSED' };
    }
  }
  return { open: true };
}

export function calculateSeatDeltaForTeam(
  participationType: 'INDIVIDUAL' | 'TEAM',
  teamMemberIds: string[] | undefined,
  minTeamSize: number,
  maxTeamSize: number,
): { ok: boolean; seatCount: number; teamCount: number; error?: string } {
  if (participationType === 'INDIVIDUAL') {
    return { ok: true, seatCount: 1, teamCount: 0 };
  }
  const uniqueMembers = Array.from(new Set((teamMemberIds || []).map((id) => id.trim()).filter(Boolean)));
  const count = Math.max(1, uniqueMembers.length);
  if (minTeamSize > 0 && count < minTeamSize) {
    return { ok: false, seatCount: count, teamCount: 1, error: 'TEAM_TOO_SMALL' };
  }
  if (maxTeamSize > 0 && count > maxTeamSize) {
    return { ok: false, seatCount: count, teamCount: 1, error: 'TEAM_TOO_LARGE' };
  }
  return { ok: true, seatCount: count, teamCount: 1 };
}

export function isReservationExpired(expiresAtIso: string | undefined, nowMs = Date.now()): boolean {
  if (!expiresAtIso) return false;
  const ts = Date.parse(expiresAtIso);
  if (Number.isNaN(ts)) return false;
  return nowMs > ts;
}

export function canReserveSeatsAtomically(params: {
  capacity: CapacityInput;
  requestedSeats: number;
  requestedTeams?: number;
}): { allowed: boolean; reason?: 'CAPACITY_FULL' | 'TEAMS_FULL' } {
  const snap = computeCapacitySnapshot(params.capacity);
  if (params.requestedTeams && params.requestedTeams > 0) {
    if (
      typeof params.capacity.maxTeams === 'number' &&
      params.capacity.maxTeams > 0 &&
      (params.capacity.registeredTeamsCount || 0) + params.requestedTeams > params.capacity.maxTeams
    ) {
      return { allowed: false, reason: 'TEAMS_FULL' };
    }
  }
  if (snap.unlimited) return { allowed: true };
  if (snap.occupied + Math.max(1, params.requestedSeats) > snap.maxParticipants) {
    return { allowed: false, reason: 'CAPACITY_FULL' };
  }
  return { allowed: true };
}

export function getRuSeatsWord(count: number): string {
  const mod10 = Math.abs(count) % 10;
  const mod100 = Math.abs(count) % 100;
  if (mod100 >= 11 && mod100 <= 14) return 'мест';
  if (mod10 === 1) return 'место';
  if (mod10 >= 2 && mod10 <= 4) return 'места';
  return 'мест';
}

import crypto from 'node:crypto';
import type { Express, Request, Response, NextFunction } from 'express';
import QRCode from 'qrcode';
import { z } from 'zod';
import { getCallerRole, getFirebaseAdmin } from './firebaseAdmin.ts';
import {
  calculateSeatDeltaForTeam,
  canRegisterParticipationMode,
  canReserveSeatsAtomically,
  isRegistrationWindowOpen,
  isReservationExpired,
  validateLimitReduction,
} from '../src/lib/capacity.ts';
import {
  CERTIFICATE_TYPE_MAP,
  buildVerificationUrl,
  checkCertificateEligibility,
  generateCertificateNumber,
  generatePublicVerificationId,
  validateLatinLegalName,
} from '../src/lib/certificates.ts';
import { generateCertificatePdfBytes } from '../src/lib/certificatePdf.ts';
import { generateInvoiceNumber } from '../src/lib/pricing.ts';
import type {
  CertificateAuditLog,
  CertificateRecord,
  CertificateRequirement,
  CertificateType,
  Hackathon,
  PublicCertificateVerification,
  RegistrationRecord,
  SeatReservation,
  WaitlistEntry,
} from '../src/types/hackarena.ts';

export interface VerifiedTokenPayload {
  sub: string;
  uid: string;
  email?: string;
  email_verified?: boolean;
  aud: string;
  iss: string;
  exp: number;
  iat: number;
}

export type AuthedReq = Request & { rawBody?: string; firebaseUser?: VerifiedTokenPayload };

type AuthMiddleware = (req: AuthedReq, res: Response, next: NextFunction) => void | Promise<void>;

function getPublicBaseUrl(req: Request): string {
  const envUrl = process.env.PUBLIC_BASE_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) return envUrl.replace(/\/+$/, '');
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && /^https?:\/\//i.test(appUrl) && !appUrl.includes('MY_APP_URL')) {
    return appUrl.replace(/\/+$/, '');
  }
  const proto = req.header('x-forwarded-proto') || req.protocol || 'https';
  const host = req.header('x-forwarded-host') || req.header('host') || 'hackarena.uz';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function safeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

function toPublicVerification(
  cert: CertificateRecord,
  replacedBy?: { certificateNumber: string; publicVerificationId: string },
): PublicCertificateVerification {
  const meta = CERTIFICATE_TYPE_MAP[cert.type] || CERTIFICATE_TYPE_MAP.PARTICIPATION;
  // Privacy-safe: NEVER expose email, phone, address, or Firebase UID!
  return {
    status: cert.status,
    certificateNumber: cert.certificateNumber,
    publicVerificationId: cert.publicVerificationId,
    recipientName: cert.publishRecipientName ? cert.recipientFullName : 'Verified Recipient (name hidden)',
    type: cert.type,
    typeHeading: meta.labelEn,
    hackathonTitle: cert.hackathonTitle,
    organizerName: cert.organizerName,
    organizationLogoUrl: cert.organizationLogoUrl,
    startDate: cert.startDate,
    endDate: cert.endDate,
    verifiedDuration: cert.verifiedDuration,
    issueDate: cert.issueDate,
    achievementText: cert.achievementText || meta.defaultAchievement,
    projectName: cert.publishProjectName ? cert.projectName : undefined,
    city: cert.city,
    country: cert.country,
    recipientRole: cert.recipientRole,
    authorizedSignatoryName: cert.authorizedSignatoryName,
    authorizedSignatoryTitle: cert.authorizedSignatoryTitle,
    revokedReason: cert.status === 'REVOKED' ? cert.revokedReason : undefined,
    replacedByCertificateNumber: replacedBy?.certificateNumber,
    replacedByPublicId: replacedBy?.publicVerificationId,
    verificationUrl: cert.verificationUrl,
  };
}

export function registerDomainRoutes(app: Express, requireAuth: AuthMiddleware) {
  // Honest system capability check (no secret leakage)
  app.get('/api/system/capabilities', (req, res) => {
    const admin = getFirebaseAdmin();
    res.json({
      adminSdkConfigured: admin.configured,
      adminSdkReason: admin.reason || null,
      projectId: admin.projectId,
      databaseId: admin.databaseId,
      publicBaseUrl: getPublicBaseUrl(req),
    });
  });

  // --- Atomic Registration with Capacity, Team Seats, Waitlist & Paid Reservation Hold ---
  const registerSchema = z.object({
    participationType: z.enum(['INDIVIDUAL', 'TEAM']),
    teamId: z.string().max(128).optional(),
    teamName: z.string().max(100).optional(),
    teamMemberIds: z.array(z.string().max(128)).max(20).optional(),
    tier: z.enum(['STANDARD', 'EARLY_BIRD', 'VIP']).default('STANDARD'),
    couponCode: z.string().max(40).optional(),
    legalNameLatin: z.string().max(120).optional(),
    userName: z.string().min(1).max(120),
    userEmail: z.string().email().max(254),
    isPaid: z.boolean().default(false),
    paymentProvider: z.enum(['FREE', 'STRIPE', 'PAYPAL', 'CLICK', 'PAYME', 'UZUM']).default('FREE'),
  });

  app.post('/api/hackathons/:id/register', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({
        error: 'ADMIN_SDK_UNCONFIGURED',
        message: 'Server-side Firestore transactions require FIREBASE_SERVICE_ACCOUNT_JSON.',
      });
      return;
    }
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_PAYLOAD', details: parsed.error.flatten() });
      return;
    }
    const db = admin.db;
    const hackId = req.params.id;
    const uid = req.firebaseUser!.uid;
    const body = parsed.data;
    const nowIso = new Date().toISOString();

    if (body.legalNameLatin && body.legalNameLatin.trim()) {
      const check = validateLatinLegalName(body.legalNameLatin);
      if (!check.ok) {
        res.status(400).json({ error: check.error || 'LATIN_REQUIRED' });
        return;
      }
    }

    try {
      const result = await db.runTransaction(async (tx) => {
        const hackRef = db.collection('hackathons').doc(hackId);
        const hackSnap = await tx.get(hackRef);
        if (!hackSnap.exists) return { status: 404, payload: { error: 'HACKATHON_NOT_FOUND' } };
        const hack = { id: hackSnap.id, ...(hackSnap.data() as Omit<Hackathon, 'id'>) };

        // Check registration window
        const win = isRegistrationWindowOpen({
          openDate: hack.registrationOpenDate,
          deadline: hack.registrationDeadline,
          status: hack.status,
        });
        if (!win.open) {
          return { status: 409, payload: { error: win.reason || 'REGISTRATION_CLOSED' } };
        }

        // Check participation format allowed by organizer
        if (!canRegisterParticipationMode(hack.participationMode, body.participationType)) {
          return { status: 400, payload: { error: 'PARTICIPATION_MODE_NOT_ALLOWED' } };
        }

        // Release any expired active reservations for this hackathon inline
        const expSnap = await tx.get(
          db
            .collection('seatReservations')
            .where('hackathonId', '==', hackId)
            .where('status', '==', 'ACTIVE')
            .limit(25),
        );
        let expiredSeats = 0;
        let expiredTeams = 0;
        const expiredRefs: FirebaseFirestore.DocumentReference[] = [];
        const expiredRegIds: string[] = [];
        expSnap.forEach((docSnap) => {
          const r = docSnap.data() as SeatReservation;
          if (isReservationExpired(r.expiresAt)) {
            expiredSeats += r.seatCount || 0;
            expiredTeams += r.teamCount || 0;
            expiredRefs.push(docSnap.ref);
            expiredRegIds.push(r.registrationId);
          }
        });

        // Duplicate registration check (prevent same user taking a seat twice)
        const existingRegsSnap = await tx.get(
          db
            .collection('registrations')
            .where('hackathonId', '==', hackId)
            .where('userId', '==', uid)
            .limit(10),
        );
        const alreadyActive = existingRegsSnap.docs.some((d) => {
          const st = (d.data() as RegistrationRecord).status;
          return st !== 'CANCELLED' && st !== 'REFUNDED';
        });
        if (alreadyActive) {
          return { status: 409, payload: { error: 'ALREADY_REGISTERED' } };
        }

        // Compute team seat count (all members count against total capacity!)
        const teamMemberIds =
          body.participationType === 'TEAM'
            ? Array.from(new Set([uid, ...(body.teamMemberIds || [])]))
            : [uid];

        // Also check none of the extra team members already hold an active seat
        if (body.participationType === 'TEAM' && teamMemberIds.length > 1) {
          const activeHackRegs = await tx.get(
            db.collection('registrations').where('hackathonId', '==', hackId).limit(500),
          );
          const takenSet = new Set<string>();
          activeHackRegs.docs.forEach((docSnap) => {
            const r = docSnap.data() as RegistrationRecord;
            if (r.status === 'CANCELLED' || r.status === 'REFUNDED') return;
            takenSet.add(r.userId);
            (r.teamMemberIds || []).forEach((m) => takenSet.add(m));
          });
          const duplicateMember = teamMemberIds.find((m) => takenSet.has(m));
          if (duplicateMember) {
            return { status: 409, payload: { error: 'TEAM_MEMBER_ALREADY_REGISTERED' } };
          }
        }

        const seatCheck = calculateSeatDeltaForTeam(
          body.participationType,
          teamMemberIds,
          hack.minTeamSize || 1,
          hack.maxTeamSize || 5,
        );
        if (!seatCheck.ok) {
          return { status: 400, payload: { error: seatCheck.error || 'INVALID_TEAM_SIZE' } };
        }

        const currentReserved = Math.max(0, (hack.reservedCount || 0) - expiredSeats);
        const currentTeams = Math.max(0, (hack.registeredTeamsCount || 0) - expiredTeams);

        const capCheck = canReserveSeatsAtomically({
          capacity: {
            maxParticipants: hack.maxParticipants,
            unlimitedParticipants: hack.unlimitedParticipants,
            registeredCount: hack.registeredCount || 0,
            reservedCount: currentReserved,
            maxTeams: hack.maxTeams,
            registeredTeamsCount: currentTeams,
          },
          requestedSeats: seatCheck.seatCount,
          requestedTeams: seatCheck.teamCount,
        });

        if (!capCheck.allowed) {
          return {
            status: 409,
            payload: {
              error: capCheck.reason || 'CAPACITY_FULL',
              waitlistEnabled: Boolean(hack.waitlistEnabled),
            },
          };
        }

        // Persist cleanup of expired reservations
        expiredRefs.forEach((ref) => tx.update(ref, { status: 'EXPIRED', updatedAt: nowIso }));
        expiredRegIds.forEach((regId) =>
          tx.update(db.collection('registrations').doc(regId), {
            status: 'CANCELLED',
            paymentStatus: 'CANCELLED',
            updatedAt: nowIso,
          }),
        );

        const isPaidHold = body.isPaid && hack.feeIndividualMinor > 0;
        const regStatus: RegistrationRecord['status'] = isPaidHold
          ? 'PENDING_PAYMENT'
          : hack.approvalMode === 'MANUAL'
            ? 'PENDING_APPROVAL'
            : 'CONFIRMED';

        const regId = safeId('reg');
        const invoiceNumber = generateInvoiceNumber('HA');
        const ttlMin = Math.max(5, Math.min(180, hack.reservationTtlMinutes || 30));
        const expiresAt = isPaidHold ? new Date(Date.now() + ttlMin * 60_000).toISOString() : undefined;
        let reservationId: string | undefined;

        const nextRegistered = isPaidHold
          ? hack.registeredCount || 0
          : (hack.registeredCount || 0) + seatCheck.seatCount;
        const nextReserved = isPaidHold ? currentReserved + seatCheck.seatCount : currentReserved;
        const nextTeams = currentTeams + seatCheck.teamCount;

        if (isPaidHold) {
          reservationId = safeId('resv');
          const resvDoc: SeatReservation = {
            id: reservationId,
            hackathonId: hackId,
            registrationId: regId,
            userId: uid,
            seatCount: seatCheck.seatCount,
            teamCount: seatCheck.teamCount,
            status: 'ACTIVE',
            expiresAt: expiresAt!,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          tx.set(db.collection('seatReservations').doc(reservationId), resvDoc);
        }

        const registration: RegistrationRecord = {
          id: regId,
          userId: uid,
          hackathonId: hackId,
          hackathonTitle: hack.title,
          userEmail: body.userEmail,
          userName: body.userName.trim(),
          legalNameLatin: body.legalNameLatin?.trim() || undefined,
          participationType: body.participationType,
          participantCount: seatCheck.seatCount,
          teamId: body.teamId,
          teamName: body.teamName?.trim(),
          teamMemberIds,
          tier: body.tier,
          couponCode: body.couponCode,
          currency: hack.currency,
          baseAmountMinor: 0,
          discountMinor: 0,
          commissionMinor: 0,
          totalAmountMinor: 0,
          netOrganizerMinor: 0,
          paymentProvider: isPaidHold ? body.paymentProvider : 'FREE',
          paymentStatus: isPaidHold ? 'PENDING' : 'SUCCEEDED',
          invoiceNumber,
          status: regStatus,
          checkedIn: false,
          reservationId,
          reservationExpiresAt: expiresAt,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const cleanReg: Record<string, unknown> = { ...registration };
        Object.keys(cleanReg).forEach((k) => cleanReg[k] === undefined && delete cleanReg[k]);
        tx.set(db.collection('registrations').doc(regId), cleanReg);

        tx.update(hackRef, {
          registeredCount: nextRegistered,
          reservedCount: nextReserved,
          registeredTeamsCount: nextTeams,
          updatedAt: nowIso,
        });

        // Mark any active waitlist entry for this user as REGISTERED
        const wlSnap = await tx.get(
          db
            .collection('waitlists')
            .where('hackathonId', '==', hackId)
            .where('userId', '==', uid)
            .limit(5),
        );
        wlSnap.forEach((docSnap) => {
          const wl = docSnap.data() as WaitlistEntry;
          if (wl.status === 'WAITING' || wl.status === 'NOTIFIED') {
            tx.update(docSnap.ref, { status: 'REGISTERED', updatedAt: nowIso });
          }
        });

        // Notify participant
        const notifId = safeId('notif');
        tx.set(db.collection('notifications').doc(notifId), {
          userId: uid,
          title:
            regStatus === 'CONFIRMED'
              ? 'Регистрация подтверждена'
              : regStatus === 'PENDING_APPROVAL'
                ? 'Заявка ожидает подтверждения'
                : 'Место временно забронировано',
          message:
            regStatus === 'CONFIRMED'
              ? `Вы зарегистрированы на ${hack.title} (${invoiceNumber}).`
              : regStatus === 'PENDING_APPROVAL'
                ? `Заявка на ${hack.title} отправлена организатору на подтверждение.`
                : `Место на ${hack.title} забронировано до ${expiresAt}.`,
          type: 'REGISTRATION',
          read: false,
          createdAt: nowIso,
        });

        return {
          status: 201,
          payload: {
            ok: true,
            registration,
            registeredCount: nextRegistered,
            reservedCount: nextReserved,
            registeredTeamsCount: nextTeams,
          },
        };
      });

      res.status(result.status).json(result.payload);
    } catch (err) {
      console.error('Atomic registration error:', err);
      res.status(500).json({ error: 'REGISTRATION_FAILED' });
    }
  });

  // --- Atomic Waitlist Enrollment ---
  const waitlistSchema = z.object({
    participationType: z.enum(['INDIVIDUAL', 'TEAM']).default('INDIVIDUAL'),
    seatCount: z.number().int().min(1).max(20).default(1),
    teamName: z.string().max(100).optional(),
    userName: z.string().min(1).max(120),
    userEmail: z.string().email().max(254),
  });

  app.post('/api/hackathons/:id/waitlist', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const parsed = waitlistSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_PAYLOAD' });
      return;
    }
    const db = admin.db;
    const hackId = req.params.id;
    const uid = req.firebaseUser!.uid;
    const nowIso = new Date().toISOString();

    try {
      const result = await db.runTransaction(async (tx) => {
        const hackSnap = await tx.get(db.collection('hackathons').doc(hackId));
        if (!hackSnap.exists) return { status: 404, payload: { error: 'HACKATHON_NOT_FOUND' } };
        const hack = hackSnap.data() as Hackathon;
        if (!hack.waitlistEnabled) {
          return { status: 409, payload: { error: 'WAITLIST_DISABLED' } };
        }

        const existing = await tx.get(
          db
            .collection('waitlists')
            .where('hackathonId', '==', hackId)
            .where('userId', '==', uid)
            .limit(5),
        );
        const activeEntry = existing.docs
          .map((d) => d.data() as WaitlistEntry)
          .find((e) => e.status === 'WAITING' || e.status === 'NOTIFIED');
        if (activeEntry) {
          return { status: 200, payload: { ok: true, alreadyQueued: true, entry: activeEntry } };
        }

        const queueSnap = await tx.get(
          db.collection('waitlists').where('hackathonId', '==', hackId).limit(500),
        );
        const waitingCount = queueSnap.docs.filter((d) => {
          const st = (d.data() as WaitlistEntry).status;
          return st === 'WAITING' || st === 'NOTIFIED';
        }).length;

        const id = safeId('wl');
        const entry: WaitlistEntry = {
          id,
          hackathonId: hackId,
          hackathonTitle: hack.title,
          userId: uid,
          userName: parsed.data.userName.trim(),
          userEmail: parsed.data.userEmail,
          participationType: parsed.data.participationType,
          seatCount: parsed.data.seatCount,
          teamName: parsed.data.teamName?.trim(),
          position: waitingCount + 1,
          status: 'WAITING',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const clean: Record<string, unknown> = { ...entry };
        Object.keys(clean).forEach((k) => clean[k] === undefined && delete clean[k]);
        tx.set(db.collection('waitlists').doc(id), clean);

        tx.set(db.collection('notifications').doc(safeId('notif')), {
          userId: uid,
          title: 'Вы в листе ожидания',
          message: `Ваша позиция в очереди на ${hack.title}: #${entry.position}. Мы уведомим вас при освобождении места.`,
          type: 'WAITLIST',
          read: false,
          createdAt: nowIso,
        });

        return { status: 201, payload: { ok: true, alreadyQueued: false, entry } };
      });
      res.status(result.status).json(result.payload);
    } catch (err) {
      console.error('Waitlist error:', err);
      res.status(500).json({ error: 'WAITLIST_FAILED' });
    }
  });

  // --- Atomic Cancellation + Release Seats + Promote Next Waitlist User ---
  app.post('/api/hackathons/:id/cancel-registration', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const db = admin.db;
    const hackId = req.params.id;
    const uid = req.firebaseUser!.uid;
    const requestedRegId = typeof req.body?.registrationId === 'string' ? req.body.registrationId : undefined;
    const nowIso = new Date().toISOString();

    try {
      const roleInfo = await getCallerRole(db, uid, req.firebaseUser?.email, req.firebaseUser?.email_verified);
      const result = await db.runTransaction(async (tx) => {
        const hackRef = db.collection('hackathons').doc(hackId);
        const hackSnap = await tx.get(hackRef);
        if (!hackSnap.exists) return { status: 404, payload: { error: 'HACKATHON_NOT_FOUND' } };
        const hack = hackSnap.data() as Hackathon;

        let regDocSnap: FirebaseFirestore.DocumentSnapshot | null = null;
        if (requestedRegId) {
          const snap = await tx.get(db.collection('registrations').doc(requestedRegId));
          if (snap.exists) regDocSnap = snap;
        } else {
          const qSnap = await tx.get(
            db
              .collection('registrations')
              .where('hackathonId', '==', hackId)
              .where('userId', '==', uid)
              .limit(10),
          );
          regDocSnap =
            qSnap.docs.find((d) => {
              const st = (d.data() as RegistrationRecord).status;
              return st !== 'CANCELLED' && st !== 'REFUNDED';
            }) || null;
        }

        if (!regDocSnap || !regDocSnap.exists) {
          return { status: 404, payload: { error: 'REGISTRATION_NOT_FOUND' } };
        }
        const reg = { id: regDocSnap.id, ...(regDocSnap.data() as Omit<RegistrationRecord, 'id'>) };
        const isEventOrganizer = roleInfo.isOrganizer && hack.organizerId === uid;
        if (reg.userId !== uid && !roleInfo.isAdmin && !isEventOrganizer) {
          return { status: 403, payload: { error: 'FORBIDDEN' } };
        }
        if (reg.status === 'CANCELLED' || reg.status === 'REFUNDED') {
          return { status: 409, payload: { error: 'ALREADY_CANCELLED' } };
        }

        const seats = Math.max(1, reg.participantCount || 1);
        const teamDelta = reg.participationType === 'TEAM' ? 1 : 0;
        const wasReserved = reg.status === 'PENDING_PAYMENT';

        const nextRegistered = wasReserved
          ? hack.registeredCount || 0
          : Math.max(0, (hack.registeredCount || 0) - seats);
        const nextReserved = wasReserved
          ? Math.max(0, (hack.reservedCount || 0) - seats)
          : hack.reservedCount || 0;
        const nextTeams = Math.max(0, (hack.registeredTeamsCount || 0) - teamDelta);

        tx.update(regDocSnap.ref, { status: 'CANCELLED', updatedAt: nowIso });
        if (reg.reservationId) {
          tx.update(db.collection('seatReservations').doc(reg.reservationId), {
            status: 'RELEASED',
            updatedAt: nowIso,
          });
        }
        tx.update(hackRef, {
          registeredCount: nextRegistered,
          reservedCount: nextReserved,
          registeredTeamsCount: nextTeams,
          updatedAt: nowIso,
        });

        // Promote next waiting entry if waitlist is enabled
        let promotedUserId: string | null = null;
        if (hack.waitlistEnabled) {
          const wlSnap = await tx.get(
            db
              .collection('waitlists')
              .where('hackathonId', '==', hackId)
              .where('status', '==', 'WAITING')
              .limit(50),
          );
          const nextEntry = wlSnap.docs
            .map((d) => ({ ref: d.ref, data: d.data() as WaitlistEntry }))
            .sort((a, b) => a.data.position - b.data.position)[0];
          if (nextEntry) {
            promotedUserId = nextEntry.data.userId;
            const offerExpires = new Date(Date.now() + 24 * 60 * 60_000).toISOString();
            tx.update(nextEntry.ref, {
              status: 'NOTIFIED',
              notifiedAt: nowIso,
              expiresAt: offerExpires,
              updatedAt: nowIso,
            });
            tx.set(db.collection('notifications').doc(safeId('notif')), {
              userId: nextEntry.data.userId,
              title: 'Освободилось место!',
              message: `Для вас освободилось место на «${hack.title}». Подтвердите регистрацию в течение 24 часов.`,
              type: 'WAITLIST',
              read: false,
              createdAt: nowIso,
            });
          }
        }

        return {
          status: 200,
          payload: {
            ok: true,
            releasedSeats: seats,
            registeredCount: nextRegistered,
            reservedCount: nextReserved,
            promotedUserId,
          },
        };
      });

      res.status(result.status).json(result.payload);
    } catch (err) {
      console.error('Cancel registration error:', err);
      res.status(500).json({ error: 'CANCEL_FAILED' });
    }
  });

  // --- Organizer/Admin Safe Capacity Settings Update (prevents lowering below occupied seats) ---
  app.post('/api/hackathons/:id/capacity', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const schema = z.object({
      maxParticipants: z.number().int().min(0).max(1_000_000),
      unlimitedParticipants: z.boolean().default(false),
      maxTeams: z.number().int().min(0).max(100_000).optional(),
      minTeamSize: z.number().int().min(1).max(20).optional(),
      maxTeamSize: z.number().int().min(1).max(20).optional(),
      participationMode: z.enum(['INDIVIDUAL', 'TEAM', 'BOTH']).optional(),
      registrationOpenDate: z.string().max(40).optional(),
      registrationDeadline: z.string().max(40).optional(),
      waitlistEnabled: z.boolean().optional(),
      approvalMode: z.enum(['AUTO', 'MANUAL']).optional(),
      reservationTtlMinutes: z.number().int().min(5).max(180).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_PAYLOAD' });
      return;
    }

    const db = admin.db;
    const hackId = req.params.id;
    const uid = req.firebaseUser!.uid;
    const roleInfo = await getCallerRole(db, uid, req.firebaseUser?.email, req.firebaseUser?.email_verified);

    try {
      const result = await db.runTransaction(async (tx) => {
        const ref = db.collection('hackathons').doc(hackId);
        const snap = await tx.get(ref);
        if (!snap.exists) return { status: 404, payload: { error: 'HACKATHON_NOT_FOUND' } };
        const hack = snap.data() as Hackathon;

        if (!roleInfo.isAdmin && !(roleInfo.isOrganizer && hack.organizerId === uid)) {
          return { status: 403, payload: { error: 'FORBIDDEN' } };
        }

        const check = validateLimitReduction(
          parsed.data.maxParticipants,
          parsed.data.unlimitedParticipants,
          hack.registeredCount || 0,
          hack.reservedCount || 0,
        );
        if (!check.ok) {
          return {
            status: 409,
            payload: { error: check.error, minAllowed: check.minAllowed },
          };
        }

        const patch: Record<string, unknown> = {
          maxParticipants: parsed.data.unlimitedParticipants ? 0 : parsed.data.maxParticipants,
          unlimitedParticipants: parsed.data.unlimitedParticipants,
          updatedAt: new Date().toISOString(),
        };
        if (parsed.data.maxTeams !== undefined) patch.maxTeams = parsed.data.maxTeams;
        if (parsed.data.minTeamSize !== undefined) patch.minTeamSize = parsed.data.minTeamSize;
        if (parsed.data.maxTeamSize !== undefined) patch.maxTeamSize = parsed.data.maxTeamSize;
        if (parsed.data.participationMode !== undefined) patch.participationMode = parsed.data.participationMode;
        if (parsed.data.registrationOpenDate !== undefined) patch.registrationOpenDate = parsed.data.registrationOpenDate;
        if (parsed.data.registrationDeadline !== undefined) patch.registrationDeadline = parsed.data.registrationDeadline;
        if (parsed.data.waitlistEnabled !== undefined) patch.waitlistEnabled = parsed.data.waitlistEnabled;
        if (parsed.data.approvalMode !== undefined) patch.approvalMode = parsed.data.approvalMode;
        if (parsed.data.reservationTtlMinutes !== undefined) patch.reservationTtlMinutes = parsed.data.reservationTtlMinutes;

        tx.update(ref, patch);
        return { status: 200, payload: { ok: true, updated: patch } };
      });
      res.status(result.status).json(result.payload);
    } catch (err) {
      console.error('Capacity update error:', err);
      res.status(500).json({ error: 'CAPACITY_UPDATE_FAILED' });
    }
  });

  // --- Organizer/Admin Check-In & Manual Approval ---
  app.post('/api/hackathons/:id/registrations/:regId/check-in', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const db = admin.db;
    const uid = req.firebaseUser!.uid;
    const roleInfo = await getCallerRole(db, uid, req.firebaseUser?.email, req.firebaseUser?.email_verified);
    const hackSnap = await db.collection('hackathons').doc(req.params.id).get();
    if (!hackSnap.exists) {
      res.status(404).json({ error: 'HACKATHON_NOT_FOUND' });
      return;
    }
    const hack = hackSnap.data() as Hackathon;
    if (!roleInfo.isAdmin && !(roleInfo.isOrganizer && hack.organizerId === uid)) {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }
    const checkedIn = req.body?.checkedIn !== false;
    const nowIso = new Date().toISOString();
    await db.collection('registrations').doc(req.params.regId).update({
      checkedIn,
      checkedInAt: checkedIn ? nowIso : '',
      updatedAt: nowIso,
    });
    res.json({ ok: true, checkedIn });
  });

  app.post('/api/hackathons/:id/registrations/:regId/approve', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const db = admin.db;
    const uid = req.firebaseUser!.uid;
    const roleInfo = await getCallerRole(db, uid, req.firebaseUser?.email, req.firebaseUser?.email_verified);
    const hackSnap = await db.collection('hackathons').doc(req.params.id).get();
    if (!hackSnap.exists) {
      res.status(404).json({ error: 'HACKATHON_NOT_FOUND' });
      return;
    }
    const hack = hackSnap.data() as Hackathon;
    if (!roleInfo.isAdmin && !(roleInfo.isOrganizer && hack.organizerId === uid)) {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }
    const decision = req.body?.decision === 'REJECT' ? 'CANCELLED' : 'CONFIRMED';
    const nowIso = new Date().toISOString();
    await db.collection('registrations').doc(req.params.regId).update({
      status: decision,
      updatedAt: nowIso,
    });
    res.json({ ok: true, status: decision });
  });

  // --- Release expired paid reservations manually or via scheduled cron ---
  app.post('/api/hackathons/:id/release-expired-reservations', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const db = admin.db;
    const hackId = req.params.id;
    const nowIso = new Date().toISOString();
    const released = await db.runTransaction(async (tx) => {
      const hackRef = db.collection('hackathons').doc(hackId);
      const hackSnap = await tx.get(hackRef);
      if (!hackSnap.exists) return 0;
      const hack = hackSnap.data() as Hackathon;
      const expSnap = await tx.get(
        db
          .collection('seatReservations')
          .where('hackathonId', '==', hackId)
          .where('status', '==', 'ACTIVE')
          .limit(50),
      );
      let seatsFreed = 0;
      let teamsFreed = 0;
      expSnap.forEach((d) => {
        const r = d.data() as SeatReservation;
        if (isReservationExpired(r.expiresAt)) {
          seatsFreed += r.seatCount || 0;
          teamsFreed += r.teamCount || 0;
          tx.update(d.ref, { status: 'EXPIRED', updatedAt: nowIso });
          tx.update(db.collection('registrations').doc(r.registrationId), {
            status: 'CANCELLED',
            paymentStatus: 'CANCELLED',
            updatedAt: nowIso,
          });
        }
      });
      if (seatsFreed > 0 || teamsFreed > 0) {
        tx.update(hackRef, {
          reservedCount: Math.max(0, (hack.reservedCount || 0) - seatsFreed),
          registeredTeamsCount: Math.max(0, (hack.registeredTeamsCount || 0) - teamsFreed),
          updatedAt: nowIso,
        });
      }
      return seatsFreed;
    });
    res.json({ ok: true, releasedSeats: released });
  });

  // ==========================================================
  // CERTIFICATES ENGINE (Design #03: Modern International)
  // ==========================================================
  const certTypeEnum = z.enum([
    'PARTICIPATION',
    'COMPLETION',
    'ACHIEVEMENT',
    'EXCELLENCE',
    'FIRST_PLACE',
    'SECOND_PLACE',
    'THIRD_PLACE',
    'FINALIST',
    'MENTOR',
    'JUDGE',
    'ORGANIZER',
  ]);
  const certReqEnum = z.enum([
    'CHECKED_IN',
    'PROJECT_SUBMITTED',
    'EVENT_COMPLETED',
    'FINALIST',
    'WINNER',
    'MANUAL_APPROVAL',
  ]);

  const issueCertSchema = z.object({
    hackathonId: z.string().min(1).max(128),
    recipientUserId: z.string().min(1).max(128),
    recipientFullName: z.string().min(2).max(120),
    recipientRole: z.string().max(80).optional(),
    projectName: z.string().max(160).optional(),
    type: certTypeEnum,
    achievementText: z.string().max(240).optional(),
    authorizedSignatoryName: z.string().min(2).max(120),
    authorizedSignatoryTitle: z.string().max(120).optional(),
    organizationName: z.string().min(2).max(160),
    organizationLogoUrl: z.string().max(500).optional(),
    signatureImageUrl: z.string().max(200_000).optional(),
    verifiedDuration: z.string().max(80).optional(),
    issueDate: z.string().max(40).optional(),
    publishRecipientName: z.boolean().default(true),
    publishProjectName: z.boolean().default(true),
    manualApproval: z.boolean().default(false),
    requirements: z.array(certReqEnum).optional(),
  });

  async function issueSingleCertificateInternal(params: {
    db: FirebaseFirestore.Firestore;
    issuerUid: string;
    issuerEmail: string;
    isAdmin: boolean;
    isOrganizer: boolean;
    baseUrl: string;
    data: z.infer<typeof issueCertSchema>;
    batchId?: string;
    replacesId?: string;
  }): Promise<{ ok: boolean; status: number; error?: string; certificate?: CertificateRecord }> {
    const { db, issuerUid, issuerEmail, isAdmin, isOrganizer, baseUrl, data, batchId, replacesId } = params;
    const latin = validateLatinLegalName(data.recipientFullName);
    if (!latin.ok) {
      return { ok: false, status: 400, error: latin.error || 'LATIN_REQUIRED' };
    }

    const hackSnap = await db.collection('hackathons').doc(data.hackathonId).get();
    if (!hackSnap.exists) return { ok: false, status: 404, error: 'HACKATHON_NOT_FOUND' };
    const hack = { id: hackSnap.id, ...(hackSnap.data() as Omit<Hackathon, 'id'>) };

    if (!isAdmin && !(isOrganizer && hack.organizerId === issuerUid)) {
      return { ok: false, status: 403, error: 'FORBIDDEN' };
    }

    // Check duplicate active certificate (unless reissuing)
    if (!replacesId) {
      const dupSnap = await db
        .collection('certificates')
        .where('hackathonId', '==', data.hackathonId)
        .where('recipientUserId', '==', data.recipientUserId)
        .limit(20)
        .get();
      const hasSameActive = dupSnap.docs.some((d) => {
        const c = d.data() as CertificateRecord;
        return c.type === data.type && c.status === 'VERIFIED';
      });
      if (hasSameActive) {
        return { ok: false, status: 409, error: 'DUPLICATE_CERTIFICATE' };
      }
    }

    // Verify eligibility (forbids issuing solely for creating an account or registering!)
    const [regSnap, subSnap] = await Promise.all([
      db
        .collection('registrations')
        .where('hackathonId', '==', data.hackathonId)
        .where('userId', '==', data.recipientUserId)
        .limit(5)
        .get(),
      db
        .collection('submissions')
        .where('hackathonId', '==', data.hackathonId)
        .where('authorId', '==', data.recipientUserId)
        .limit(5)
        .get(),
    ]);

    const reg = regSnap.docs[0]?.data() as RegistrationRecord | undefined;
    const sub = subSnap.docs[0]?.data() as { title?: string; status?: string } | undefined;
    const reqList: CertificateRequirement[] =
      data.requirements && data.requirements.length > 0
        ? data.requirements
        : hack.certificateRequirements && hack.certificateRequirements.length > 0
          ? hack.certificateRequirements
          : ['CHECKED_IN', 'PROJECT_SUBMITTED', 'EVENT_COMPLETED', 'MANUAL_APPROVAL'];

    const eligibility = checkCertificateEligibility({
      requirements: reqList,
      checkedIn: Boolean(reg?.checkedIn),
      hasSubmittedProject: Boolean(sub && sub.status && sub.status !== 'DRAFT'),
      eventCompleted: hack.status === 'COMPLETED' && Boolean(reg?.status === 'CONFIRMED'),
      isFinalist: sub?.status === 'FINALIST' || sub?.status === 'WINNER',
      isWinner: sub?.status === 'WINNER',
      manualApproval: data.manualApproval,
    });

    if (!eligibility.eligible) {
      return { ok: false, status: 409, error: 'ELIGIBILITY_NOT_MET' };
    }

    const nowIso = new Date().toISOString();
    const issueDate = data.issueDate || nowIso.slice(0, 10);
    const certYear = new Date(Date.parse(issueDate) || Date.now()).getUTCFullYear();
    const id = safeId('cert');
    const certificateNumber = generateCertificateNumber(certYear);
    const publicVerificationId = generatePublicVerificationId();
    const verificationUrl = buildVerificationUrl(baseUrl, publicVerificationId);
    const meta = CERTIFICATE_TYPE_MAP[data.type] || CERTIFICATE_TYPE_MAP.PARTICIPATION;

    const cert: CertificateRecord = {
      id,
      certificateNumber,
      publicVerificationId,
      hackathonId: hack.id,
      hackathonTitle: hack.title,
      organizerId: hack.organizerId,
      organizerName: data.organizationName.trim(),
      organizationLogoUrl: data.organizationLogoUrl?.trim() || undefined,
      recipientUserId: data.recipientUserId,
      recipientFullName: latin.normalized,
      recipientRole: data.recipientRole?.trim() || meta.defaultRole,
      projectName: data.projectName?.trim() || sub?.title || undefined,
      city: hack.city || undefined,
      country: hack.country || undefined,
      startDate: hack.startDate,
      endDate: hack.endDate,
      verifiedDuration: data.verifiedDuration?.trim() || hack.verifiedDuration || undefined,
      issueDate,
      type: data.type,
      achievementText: data.achievementText?.trim() || meta.defaultAchievement,
      authorizedSignatoryName: data.authorizedSignatoryName.trim(),
      authorizedSignatoryTitle: data.authorizedSignatoryTitle?.trim() || 'Event Organizer',
      signatureImageUrl: data.signatureImageUrl || undefined,
      verificationUrl,
      status: 'VERIFIED',
      publishRecipientName: data.publishRecipientName,
      publishProjectName: data.publishProjectName,
      showInProfile: true,
      eligibilityReason: eligibility.matchedReason || 'MANUAL_APPROVAL',
      replacesCertificateId: replacesId,
      batchId,
      issuedByUserId: issuerUid,
      issuedAt: nowIso,
      updatedAt: nowIso,
    };

    const cleanCert: Record<string, unknown> = { ...cert };
    Object.keys(cleanCert).forEach((k) => cleanCert[k] === undefined && delete cleanCert[k]);
    await db.collection('certificates').doc(id).set(cleanCert);

    const auditEntry: CertificateAuditLog = {
      id: safeId('caud'),
      certificateId: id,
      certificateNumber,
      hackathonId: hack.id,
      actorId: issuerUid,
      actorEmail: issuerEmail,
      action: replacesId ? 'REISSUED' : batchId ? 'BULK_ISSUED' : 'ISSUED',
      batchId,
      createdAt: nowIso,
    };
    const cleanAudit: Record<string, unknown> = { ...auditEntry };
    Object.keys(cleanAudit).forEach((k) => cleanAudit[k] === undefined && delete cleanAudit[k]);
    await db.collection('certificateAuditLogs').doc(auditEntry.id).set(cleanAudit);

    await db.collection('notifications').doc(safeId('notif')).set({
      userId: cert.recipientUserId,
      title: 'Выдан новый сертификат!',
      message: `Вам выдан ${meta.labelRu} (${certificateNumber}) за «${hack.title}».`,
      type: 'CERTIFICATE',
      read: false,
      createdAt: nowIso,
    });

    return { ok: true, status: 201, certificate: cert };
  }

  app.post('/api/certificates/issue', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const parsed = issueCertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_PAYLOAD', details: parsed.error.flatten() });
      return;
    }
    const roleInfo = await getCallerRole(
      admin.db,
      req.firebaseUser!.uid,
      req.firebaseUser?.email,
      req.firebaseUser?.email_verified,
    );
    const out = await issueSingleCertificateInternal({
      db: admin.db,
      issuerUid: req.firebaseUser!.uid,
      issuerEmail: req.firebaseUser!.email || '',
      isAdmin: roleInfo.isAdmin,
      isOrganizer: roleInfo.isOrganizer,
      baseUrl: getPublicBaseUrl(req),
      data: parsed.data,
    });
    res.status(out.status).json(out.ok ? { ok: true, certificate: out.certificate } : { error: out.error });
  });

  app.post('/api/certificates/bulk-issue', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const bulkSchema = z.object({
      recipients: z.array(issueCertSchema).min(1).max(100),
    });
    const parsed = bulkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'INVALID_PAYLOAD' });
      return;
    }
    const roleInfo = await getCallerRole(
      admin.db,
      req.firebaseUser!.uid,
      req.firebaseUser?.email,
      req.firebaseUser?.email_verified,
    );
    const batchId = safeId('batch');
    const issued: CertificateRecord[] = [];
    const skipped: { recipientUserId: string; reason: string }[] = [];

    for (const item of parsed.data.recipients) {
      const out = await issueSingleCertificateInternal({
        db: admin.db,
        issuerUid: req.firebaseUser!.uid,
        issuerEmail: req.firebaseUser!.email || '',
        isAdmin: roleInfo.isAdmin,
        isOrganizer: roleInfo.isOrganizer,
        baseUrl: getPublicBaseUrl(req),
        data: item,
        batchId,
      });
      if (out.ok && out.certificate) issued.push(out.certificate);
      else skipped.push({ recipientUserId: item.recipientUserId, reason: out.error || 'FAILED' });
    }

    res.status(200).json({ ok: true, batchId, issuedCount: issued.length, skipped, issued });
  });

  app.post('/api/certificates/:id/revoke', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 3) {
      res.status(400).json({ error: 'REASON_REQUIRED' });
      return;
    }
    const db = admin.db;
    const uid = req.firebaseUser!.uid;
    const roleInfo = await getCallerRole(db, uid, req.firebaseUser?.email, req.firebaseUser?.email_verified);
    const certRef = db.collection('certificates').doc(req.params.id);
    const snap = await certRef.get();
    if (!snap.exists) {
      res.status(404).json({ error: 'CERTIFICATE_NOT_FOUND' });
      return;
    }
    const cert = snap.data() as CertificateRecord;
    if (!roleInfo.isAdmin && !(roleInfo.isOrganizer && cert.organizerId === uid)) {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }
    const nowIso = new Date().toISOString();
    await certRef.update({ status: 'REVOKED', revokedReason: reason.slice(0, 400), revokedAt: nowIso, updatedAt: nowIso });
    await db.collection('certificateAuditLogs').doc(safeId('caud')).set({
      certificateId: snap.id,
      certificateNumber: cert.certificateNumber,
      hackathonId: cert.hackathonId,
      actorId: uid,
      actorEmail: req.firebaseUser?.email || '',
      action: 'REVOKED',
      reason: reason.slice(0, 400),
      createdAt: nowIso,
    });
    res.json({ ok: true, status: 'REVOKED' });
  });

  app.post('/api/certificates/:id/reissue', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const db = admin.db;
    const uid = req.firebaseUser!.uid;
    const roleInfo = await getCallerRole(db, uid, req.firebaseUser?.email, req.firebaseUser?.email_verified);
    const oldRef = db.collection('certificates').doc(req.params.id);
    const oldSnap = await oldRef.get();
    if (!oldSnap.exists) {
      res.status(404).json({ error: 'CERTIFICATE_NOT_FOUND' });
      return;
    }
    const oldCert = { id: oldSnap.id, ...(oldSnap.data() as Omit<CertificateRecord, 'id'>) };
    if (!roleInfo.isAdmin && !(roleInfo.isOrganizer && oldCert.organizerId === uid)) {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }

    const newName = String(req.body?.recipientFullName || oldCert.recipientFullName).trim();
    const out = await issueSingleCertificateInternal({
      db,
      issuerUid: uid,
      issuerEmail: req.firebaseUser?.email || '',
      isAdmin: roleInfo.isAdmin,
      isOrganizer: roleInfo.isOrganizer,
      baseUrl: getPublicBaseUrl(req),
      replacesId: oldCert.id,
      data: {
        hackathonId: oldCert.hackathonId,
        recipientUserId: oldCert.recipientUserId,
        recipientFullName: newName,
        recipientRole: req.body?.recipientRole || oldCert.recipientRole,
        projectName: req.body?.projectName || oldCert.projectName,
        type: (req.body?.type as CertificateType) || oldCert.type,
        achievementText: req.body?.achievementText || oldCert.achievementText,
        authorizedSignatoryName: oldCert.authorizedSignatoryName,
        authorizedSignatoryTitle: oldCert.authorizedSignatoryTitle,
        organizationName: oldCert.organizerName,
        organizationLogoUrl: oldCert.organizationLogoUrl,
        signatureImageUrl: oldCert.signatureImageUrl,
        verifiedDuration: oldCert.verifiedDuration,
        issueDate: new Date().toISOString().slice(0, 10),
        publishRecipientName: oldCert.publishRecipientName,
        publishProjectName: oldCert.publishProjectName,
        manualApproval: true,
      },
    });
    if (!out.ok || !out.certificate) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    await oldRef.update({
      status: 'REPLACED',
      replacedByCertificateId: out.certificate.id,
      updatedAt: new Date().toISOString(),
    });
    res.status(201).json({ ok: true, certificate: out.certificate, replacedId: oldCert.id });
  });

  app.post('/api/certificates/:id/request-correction', requireAuth, async (req: AuthedReq, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    const requestedName = String(req.body?.requestedName || '').trim();
    const reason = String(req.body?.reason || '').trim();
    const check = validateLatinLegalName(requestedName);
    if (!check.ok) {
      res.status(400).json({ error: check.error || 'LATIN_REQUIRED' });
      return;
    }
    const db = admin.db;
    const uid = req.firebaseUser!.uid;
    const certRef = db.collection('certificates').doc(req.params.id);
    const snap = await certRef.get();
    if (!snap.exists) {
      res.status(404).json({ error: 'CERTIFICATE_NOT_FOUND' });
      return;
    }
    const cert = snap.data() as CertificateRecord;
    if (cert.recipientUserId !== uid) {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }
    const nowIso = new Date().toISOString();
    await certRef.update({
      correctionRequest: {
        requestedName: check.normalized,
        reason: reason.slice(0, 300),
        status: 'PENDING',
        requestedAt: nowIso,
      },
      updatedAt: nowIso,
    });
    await db.collection('certificateAuditLogs').doc(safeId('caud')).set({
      certificateId: snap.id,
      certificateNumber: cert.certificateNumber,
      hackathonId: cert.hackathonId,
      actorId: uid,
      actorEmail: req.firebaseUser?.email || '',
      action: 'CORRECTION_REQUESTED',
      reason: `Requested Latin name: ${check.normalized}`,
      createdAt: nowIso,
    });
    res.json({ ok: true });
  });

  // Helper to resolve certificate by publicVerificationId OR certificateNumber
  async function findCertificateByIdentifier(db: FirebaseFirestore.Firestore, identifier: string) {
    const clean = identifier.trim();
    if (!clean) return null;
    const byToken = await db
      .collection('certificates')
      .where('publicVerificationId', '==', clean)
      .limit(1)
      .get();
    if (!byToken.empty) {
      const d = byToken.docs[0];
      return { id: d.id, ...(d.data() as Omit<CertificateRecord, 'id'>) };
    }
    const byNumber = await db
      .collection('certificates')
      .where('certificateNumber', '==', clean.toUpperCase())
      .limit(1)
      .get();
    if (!byNumber.empty) {
      const d = byNumber.docs[0];
      return { id: d.id, ...(d.data() as Omit<CertificateRecord, 'id'>) };
    }
    return null;
  }

  // --- Public unauthenticated verification (ZERO PII leaked!) ---
  app.get('/api/certificates/verify/:identifier', async (req, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ status: 'NOT_FOUND', error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    try {
      const cert = await findCertificateByIdentifier(admin.db, req.params.identifier);
      if (!cert) {
        res.status(404).json({ status: 'NOT_FOUND' });
        return;
      }
      let replacedBy: { certificateNumber: string; publicVerificationId: string } | undefined;
      if (cert.status === 'REPLACED' && cert.replacedByCertificateId) {
        const repSnap = await admin.db.collection('certificates').doc(cert.replacedByCertificateId).get();
        if (repSnap.exists) {
          const r = repSnap.data() as CertificateRecord;
          replacedBy = {
            certificateNumber: r.certificateNumber,
            publicVerificationId: r.publicVerificationId,
          };
        }
      }
      res.json(toPublicVerification(cert, replacedBy));
    } catch (err) {
      console.error('Verify error:', err);
      res.status(500).json({ status: 'NOT_FOUND', error: 'VERIFY_FAILED' });
    }
  });

  // --- On-demand Vector PDF Download (A4 Landscape, Design #03) ---
  app.get('/api/certificates/:identifier/pdf', async (req, res) => {
    const admin = getFirebaseAdmin();
    if (!admin.configured || !admin.db) {
      res.status(503).json({ error: 'ADMIN_SDK_UNCONFIGURED' });
      return;
    }
    try {
      const cert = await findCertificateByIdentifier(admin.db, req.params.identifier);
      if (!cert) {
        res.status(404).json({ error: 'CERTIFICATE_NOT_FOUND' });
        return;
      }
      const pdfBytes = await generateCertificatePdfBytes({
        certificateNumber: cert.certificateNumber,
        recipientFullName: cert.recipientFullName,
        type: cert.type,
        hackathonTitle: cert.hackathonTitle,
        organizerName: cert.organizerName,
        organizationLogoUrl: cert.organizationLogoUrl,
        projectName: cert.publishProjectName ? cert.projectName : undefined,
        recipientRole: cert.recipientRole,
        city: cert.city,
        country: cert.country,
        startDate: cert.startDate,
        endDate: cert.endDate,
        verifiedDuration: cert.verifiedDuration,
        issueDate: cert.issueDate,
        authorizedSignatoryName: cert.authorizedSignatoryName,
        authorizedSignatoryTitle: cert.authorizedSignatoryTitle,
        signatureImageUrl: cert.signatureImageUrl,
        verificationUrl: cert.verificationUrl,
        status: cert.status,
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="HackArena-${cert.certificateNumber}.pdf"`,
      );
      res.send(Buffer.from(pdfBytes));
    } catch (err) {
      console.error('PDF generation error:', err);
      res.status(500).json({ error: 'PDF_GENERATION_FAILED' });
    }
  });

  // --- Real QR code PNG endpoint ---
  app.get('/api/certificates/:identifier/qr', async (req, res) => {
    const verifyUrl = buildVerificationUrl(getPublicBaseUrl(req), req.params.identifier);
    const buf = await QRCode.toBuffer(verifyUrl, {
      type: 'png',
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0A1733', light: '#FFFFFF' },
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buf);
  });
}

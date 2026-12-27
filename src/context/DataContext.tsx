import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { INITIAL_CATEGORIES, INITIAL_HACKATHONS } from '../data/seedData.ts';
import { BOOTSTRAPPED_ADMIN_EMAIL, db } from '../lib/firebase.ts';
import { useAuth } from './AuthContext.tsx';
import type {
  AccountStatus,
  AuditLogItem,
  CategoryItem,
  CertificateAuditLog,
  CertificateRecord,
  CertificateRequirement,
  CertificateType,
  CouponItem,
  EvaluationRecord,
  FinancialLedgerEntry,
  Hackathon,
  HackathonStatus,
  NotificationItem,
  PaymentRecord,
  PayoutItem,
  PlatformSettings,
  RegistrationRecord,
  SubmissionRecord,
  TeamMessage,
  TeamRecord,
  UserProfile,
  UserRole,
  WaitlistEntry,
} from '../types/hackarena.ts';

export interface SystemCapabilities {
  adminSdkConfigured: boolean;
  adminSdkReason: string | null;
  projectId: string;
  databaseId: string;
  publicBaseUrl: string;
  paymentMode?: 'test' | 'live';
  paymentsEnabled?: boolean;
  commissionPct?: number;
}

export interface ApiResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export interface IssueCertificatePayload {
  hackathonId: string;
  recipientUserId: string;
  recipientFullName: string;
  recipientRole?: string;
  projectName?: string;
  type: CertificateType;
  achievementText?: string;
  authorizedSignatoryName: string;
  authorizedSignatoryTitle?: string;
  organizationName: string;
  organizationLogoUrl?: string;
  signatureImageUrl?: string;
  verifiedDuration?: string;
  issueDate?: string;
  publishRecipientName?: boolean;
  publishProjectName?: boolean;
  manualApproval?: boolean;
  requirements?: CertificateRequirement[];
}

const DEFAULT_SETTINGS: PlatformSettings = {
  platformName: 'HackArena',
  commissionPct: 4,
  defaultCurrency: 'USD',
  maintenanceMode: false,
  allowRegistrations: true,
  supportedLanguages: ['ru', 'uz', 'en'],
  announcement: '',
};

const PUBLIC_HACKATHON_STATUSES: HackathonStatus[] = [
  'PUBLISHED',
  'REGISTRATION_OPEN',
  'IN_PROGRESS',
  'COMPLETED',
];

const PUBLIC_SUBMISSION_STATUSES: SubmissionRecord['status'][] = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'FINALIST',
  'WINNER',
];

interface DataContextValue {
  hackathons: Hackathon[];
  categories: CategoryItem[];
  registrations: RegistrationRecord[];
  payments: PaymentRecord[];
  teams: TeamRecord[];
  submissions: SubmissionRecord[];
  evaluations: EvaluationRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLogItem[];
  coupons: CouponItem[];
  payouts: PayoutItem[];
  users: UserProfile[];
  waitlists: WaitlistEntry[];
  certificates: CertificateRecord[];
  certificateAuditLogs: CertificateAuditLog[];
  financialLedger: FinancialLedgerEntry[];
  systemCapabilities: SystemCapabilities | null;
  settings: PlatformSettings;
  favorites: string[];
  loadingPublic: boolean;
  loadingPrivate: boolean;
  dataError: string | null;
  refreshPublicData: () => Promise<void>;
  refreshPrivateData: () => Promise<void>;
  toggleFavorite: (hackathonId: string) => void;
  addAuditLog: (action: string, targetType: string, targetId: string, details: string) => Promise<void>;
  addNotification: (userId: string, title: string, message: string, type: NotificationItem['type']) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  createHackathon: (hackathon: Omit<Hackathon, 'id' | 'createdAt' | 'updatedAt' | 'registeredCount'>) => Promise<Hackathon>;
  updateHackathon: (id: string, patch: Partial<Hackathon>) => Promise<void>;
  updateHackathonStatus: (id: string, status: HackathonStatus) => Promise<void>;
  deleteHackathon: (id: string) => Promise<void>;
  createCategory: (cat: Omit<CategoryItem, 'id' | 'hackathonCount'>) => Promise<CategoryItem>;
  deleteCategory: (id: string) => Promise<void>;
  recordFreeRegistration: (reg: RegistrationRecord) => Promise<void>;
  registerForHackathonAtomic: (
    hackathonId: string,
    payload: {
      participationType: 'INDIVIDUAL' | 'TEAM';
      teamId?: string;
      teamName?: string;
      teamMemberIds?: string[];
      tier?: 'STANDARD' | 'EARLY_BIRD' | 'VIP';
      couponCode?: string;
      legalNameLatin?: string;
      userName: string;
      userEmail: string;
      isPaid?: boolean;
      paymentProvider?: 'FREE' | 'GLOBAL_PAY' | 'STRIPE' | 'PAYPAL' | 'CLICK' | 'PAYME' | 'UZUM';
    },
  ) => Promise<ApiResult<{ registration: RegistrationRecord; registeredCount: number; reservedCount: number; registeredTeamsCount: number }>>;
  joinWaitlistAtomic: (
    hackathonId: string,
    payload: {
      participationType?: 'INDIVIDUAL' | 'TEAM';
      seatCount?: number;
      teamName?: string;
      userName: string;
      userEmail: string;
    },
  ) => Promise<ApiResult<{ alreadyQueued: boolean; entry: WaitlistEntry }>>;
  cancelRegistrationAtomic: (
    hackathonId: string,
    registrationId?: string,
  ) => Promise<ApiResult<{ releasedSeats: number; registeredCount: number; reservedCount: number; promotedUserId: string | null }>>;
  updateHackathonCapacity: (
    hackathonId: string,
    payload: {
      maxParticipants: number;
      unlimitedParticipants: boolean;
      maxTeams?: number;
      minTeamSize?: number;
      maxTeamSize?: number;
      participationMode?: 'INDIVIDUAL' | 'TEAM' | 'BOTH';
      registrationOpenDate?: string;
      registrationDeadline?: string;
      waitlistEnabled?: boolean;
      approvalMode?: 'AUTO' | 'MANUAL';
      reservationTtlMinutes?: number;
    },
  ) => Promise<ApiResult<{ updated: Partial<Hackathon> }>>;
  toggleRegistrationCheckIn: (hackathonId: string, regId: string, checkedIn: boolean) => Promise<ApiResult>;
  decideRegistrationApproval: (
    hackathonId: string,
    regId: string,
    decision: 'APPROVE' | 'REJECT',
  ) => Promise<ApiResult>;
  verifyVolunteerHours: (
    hackathonId: string,
    regId: string,
    attendedVerified: boolean,
    verifiedHours: number,
  ) => Promise<ApiResult>;
  createTestPayment: (payload: {
    hackathonId: string;
    currency: 'USD' | 'UZS' | 'EUR';
    tier?: 'STANDARD' | 'EARLY_BIRD' | 'VIP';
    participationType?: 'INDIVIDUAL' | 'TEAM';
    provider?: 'GLOBAL_PAY' | 'CLICK' | 'PAYME' | 'UZUM' | 'STRIPE' | 'PAYPAL';
  }) => Promise<ApiResult<{ payment: PaymentRecord }>>;
  requestPayoutAtomic: (payload: {
    currency: 'USD' | 'UZS' | 'EUR';
    amountMinor: number;
    mode: 'TEST' | 'LIVE';
    method: string;
    payoutDetailsSummary?: string;
  }) => Promise<ApiResult<{ payout: PayoutItem }>>;
  updatePayoutStatusAtomic: (
    payoutId: string,
    payload: {
      status: 'APPROVED' | 'PROCESSING' | 'PAID' | 'REJECTED' | 'CANCELLED';
      transactionNumber?: string;
      rejectionReason?: string;
      note?: string;
    },
  ) => Promise<ApiResult<{ payout: PayoutItem }>>;
  issueCertificate: (payload: IssueCertificatePayload) => Promise<ApiResult<{ certificate: CertificateRecord }>>;
  bulkIssueCertificates: (
    recipients: IssueCertificatePayload[],
  ) => Promise<ApiResult<{ batchId: string; issuedCount: number; skipped: { recipientUserId: string; reason: string }[]; issued: CertificateRecord[] }>>;
  revokeCertificate: (certificateId: string, reason: string) => Promise<ApiResult>;
  reissueCertificate: (
    certificateId: string,
    patch: { recipientFullName?: string; recipientRole?: string; projectName?: string; type?: CertificateType; achievementText?: string },
  ) => Promise<ApiResult<{ certificate: CertificateRecord; replacedId: string }>>;
  requestCertificateCorrection: (
    certificateId: string,
    requestedName: string,
    reason: string,
  ) => Promise<ApiResult>;
  toggleCertificateInProfile: (certificateId: string) => void;
  refundPayment: (paymentId: string) => Promise<{ ok: boolean; error?: string }>;
  createTeam: (team: Omit<TeamRecord, 'id' | 'inviteCode' | 'createdAt' | 'updatedAt'>) => Promise<TeamRecord>;
  joinTeamByCode: (inviteCode: string, userId: string, userName?: string) => Promise<{ ok: boolean; message: string }>;
  leaveTeam: (teamId: string, userId: string) => Promise<{ ok: boolean; message: string }>;
  removeTeamMember: (teamId: string, memberId: string) => Promise<{ ok: boolean; message: string }>;
  transferTeamLeadership: (teamId: string, newLeaderId: string, newLeaderName?: string) => Promise<{ ok: boolean; message: string }>;
  getTeamMessages: (teamId: string) => TeamMessage[];
  sendTeamMessage: (teamId: string, text: string) => Promise<TeamMessage>;
  createSubmission: (sub: Omit<SubmissionRecord, 'id' | 'averageScore' | 'evaluationCount' | 'createdAt' | 'updatedAt'>) => Promise<SubmissionRecord>;
  updateSubmission: (id: string, patch: Partial<SubmissionRecord>) => Promise<void>;
  submitEvaluation: (ev: Omit<EvaluationRecord, 'id' | 'createdAt'>) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<{ ok: boolean; error?: string }>;
  updateUserStatus: (uid: string, status: AccountStatus) => Promise<{ ok: boolean; error?: string }>;
  createCoupon: (coupon: Omit<CouponItem, 'id' | 'usedCount'>) => Promise<CouponItem>;
  toggleCoupon: (id: string) => Promise<void>;
  createPayoutRequest: (payout: Omit<PayoutItem, 'id' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<PayoutItem>;
  updatePayoutStatus: (id: string, status: PayoutItem['status']) => Promise<void>;
  updateSettings: (patch: Partial<PlatformSettings>) => Promise<void>;
  seedInitialDataToFirestore: () => Promise<{ ok: boolean; message: string }>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

function safeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// Keep Firestore write payload strictly matching rules hasOnly keys
function pickHackathonFields(h: Hackathon) {
  const base: Record<string, unknown> = {
    slug: h.slug,
    title: h.title,
    tagline: h.tagline || '',
    description: h.description || '',
    category: h.category,
    organizerId: h.organizerId,
    organizerName: h.organizerName,
    coverImage: h.coverImage || '',
    status: h.status === 'REGISTRATION_CLOSED' ? 'COMPLETED' : h.status,
    location: h.location || '',
    format: h.format,
    startDate: h.startDate,
    endDate: h.endDate,
    registrationDeadline: h.registrationDeadline,
    currency: h.currency,
    feeIndividualMinor: h.eventType === 'VOLUNTEERING' ? 0 : h.feeIndividualMinor,
    feeTeamMinor: h.eventType === 'VOLUNTEERING' ? 0 : h.feeTeamMinor,
    earlyBirdDiscountPct: h.earlyBirdDiscountPct,
    prizePoolMinor: h.prizePoolMinor,
    maxParticipants: h.maxParticipants,
    registeredCount: h.registeredCount,
    maxTeamSize: h.maxTeamSize,
    minTeamSize: h.minTeamSize,
    rules: h.rules || '',
    featured: Boolean(h.featured),
    createdAt: h.createdAt,
    updatedAt: h.updatedAt,
  };
  const optionalKeys: Array<keyof Hackathon> = [
    'eventType',
    'volunteerCategory',
    'requirements',
    'minAge',
    'address',
    'city',
    'country',
    'volunteerHours',
    'responsibilities',
    'participationTerms',
    'contactInfo',
    'autoCloseRegistration',
    'unlimitedParticipants',
    'maxTeams',
    'participationMode',
    'registrationOpenDate',
    'waitlistEnabled',
    'approvalMode',
    'reservationTtlMinutes',
  ];
  for (const key of optionalKeys) {
    if (h[key] !== undefined) base[key] = h[key];
  }
  return base;
}

function pickTeamFields(team: TeamRecord) {
  return {
    name: team.name,
    hackathonId: team.hackathonId,
    hackathonTitle: team.hackathonTitle,
    leaderId: team.leaderId,
    leaderName: team.leaderName,
    description: team.description || '',
    inviteCode: team.inviteCode,
    memberIds: team.memberIds,
    maxSize: team.maxSize,
    status: team.status,
    createdAt: team.createdAt,
    updatedAt: team.updatedAt,
  };
}

function pickSubmissionFields(sub: SubmissionRecord) {
  return {
    hackathonId: sub.hackathonId,
    hackathonTitle: sub.hackathonTitle,
    teamId: sub.teamId || '',
    teamName: sub.teamName,
    authorId: sub.authorId,
    repoUrl: sub.repoUrl || '',
    demoUrl: sub.demoUrl || '',
    videoUrl: sub.videoUrl || '',
    title: sub.title,
    summary: sub.summary,
    techStack: (sub.techStack || []).slice(0, 12),
    status: sub.status === 'EVALUATED' ? 'UNDER_REVIEW' : sub.status,
    averageScore: sub.averageScore || 0,
    evaluationCount: sub.evaluationCount || 0,
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
  };
}

function readLocalFavorites(uid: string): string[] {
  try {
    const raw = window.localStorage.getItem(`hackarena_favs_${uid || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readTeamChat(teamId: string): TeamMessage[] {
  try {
    const raw = window.localStorage.getItem(`hackarena_chat_${teamId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { firebaseUser, profile, authReady, isAdmin, isSuperAdmin, getIdToken } = useAuth();

  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [evaluations, setEvaluations] = useState<EvaluationRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [waitlists, setWaitlists] = useState<WaitlistEntry[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [certificateAuditLogs, setCertificateAuditLogs] = useState<CertificateAuditLog[]>([]);
  const [financialLedger, setFinancialLedger] = useState<FinancialLedgerEntry[]>([]);
  const [systemCapabilities, setSystemCapabilities] = useState<SystemCapabilities | null>(null);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [favorites, setFavorites] = useState<string[]>(() => readLocalFavorites('guest'));
  const [teamChats, setTeamChats] = useState<Record<string, TeamMessage[]>>({});
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingPrivate, setLoadingPrivate] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/system/capabilities', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((caps) => {
        if (caps) setSystemCapabilities(caps as SystemCapabilities);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setFavorites(readLocalFavorites(firebaseUser?.uid || 'guest'));
  }, [firebaseUser?.uid]);

  const toggleFavorite = useCallback(
    (hackathonId: string) => {
      const key = `hackarena_favs_${firebaseUser?.uid || 'guest'}`;
      setFavorites((prev) => {
        const next = prev.includes(hackathonId)
          ? prev.filter((id) => id !== hackathonId)
          : [...prev, hackathonId];
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [firebaseUser?.uid],
  );

  // Public catalog fetch (strictly matches firestore.rules list conditions!)
  const refreshPublicData = useCallback(async () => {
    setLoadingPublic(true);
    setDataError(null);
    try {
      const hacksQuery = isAdmin
        ? query(collection(db, 'hackathons'), limit(50))
        : query(collection(db, 'hackathons'), where('status', 'in', PUBLIC_HACKATHON_STATUSES), limit(50));

      const subsQuery = isAdmin
        ? query(collection(db, 'submissions'), limit(60))
        : query(collection(db, 'submissions'), where('status', 'in', PUBLIC_SUBMISSION_STATUSES), limit(60));

      const [hacksSnap, catsSnap, subsSnap, settingsSnap] = await Promise.allSettled([
        getDocs(hacksQuery),
        getDocs(query(collection(db, 'categories'), limit(40))),
        getDocs(subsQuery),
        getDocs(query(collection(db, 'platformSettings'), limit(5))),
      ]);

      if (hacksSnap.status === 'fulfilled') {
        const rows = hacksSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Hackathon, 'id'>) }));
        setHackathons(rows);
      } else {
        console.error('Failed to load hackathons:', hacksSnap.reason);
      }

      if (catsSnap.status === 'fulfilled') {
        const rows = catsSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryItem, 'id'>) }));
        setCategories(rows);
      } else {
        console.error('Failed to load categories:', catsSnap.reason);
      }

      if (subsSnap.status === 'fulfilled') {
        const rows = subsSnap.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SubmissionRecord, 'id'>) }));
        setSubmissions(rows);
      } else {
        console.error('Failed to load submissions:', subsSnap.reason);
      }

      if (settingsSnap.status === 'fulfilled') {
        const globalDoc = settingsSnap.value.docs.find((d) => d.id === 'global');
        if (globalDoc) {
          setSettings({ ...DEFAULT_SETTINGS, ...(globalDoc.data() as Partial<PlatformSettings>) });
        }
      }
    } catch (err) {
      console.error('Public data fetch error:', err);
      setDataError('PUBLIC_LOAD_FAILED');
    } finally {
      setLoadingPublic(false);
    }
  }, [isAdmin]);

  // Authenticated private data fetch (zero cross-user leakage!)
  const refreshPrivateData = useCallback(async () => {
    if (!firebaseUser) {
      setRegistrations([]);
      setPayments([]);
      setTeams([]);
      setEvaluations([]);
      setNotifications([]);
      setAuditLogs([]);
      setCoupons([]);
      setPayouts([]);
      setUsers([]);
      setWaitlists([]);
      setCertificates([]);
      setCertificateAuditLogs([]);
      setFinancialLedger([]);
      return;
    }

    setLoadingPrivate(true);
    const uid = firebaseUser.uid;
    const isOrganizer = profile?.role === 'ORGANIZER' || isAdmin;
    const isJudge = profile?.role === 'JUDGE' || isAdmin;

    try {
      const tasks: Promise<void>[] = [];

      // Registrations
      tasks.push(
        getDocs(
          isAdmin
            ? query(collection(db, 'registrations'), limit(100))
            : query(collection(db, 'registrations'), where('userId', '==', uid), limit(50)),
        )
          .then((snap) =>
            setRegistrations(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RegistrationRecord, 'id'>) })),
            ),
          )
          .catch((e) => console.error('Failed to load registrations:', e)),
      );

      // Payments
      tasks.push(
        getDocs(
          isAdmin
            ? query(collection(db, 'payments'), limit(100))
            : query(collection(db, 'payments'), where('userId', '==', uid), limit(50)),
        )
          .then((snap) =>
            setPayments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))),
          )
          .catch((e) => console.error('Failed to load payments:', e)),
      );

      // Teams
      tasks.push(
        getDocs(
          isAdmin
            ? query(collection(db, 'teams'), limit(100))
            : query(collection(db, 'teams'), where('memberIds', 'array-contains', uid), limit(50)),
        )
          .then((snap) =>
            setTeams(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamRecord, 'id'>) }))),
          )
          .catch((e) => console.error('Failed to load teams:', e)),
      );

      // Notifications
      tasks.push(
        getDocs(
          isAdmin
            ? query(collection(db, 'notifications'), limit(100))
            : query(collection(db, 'notifications'), where('userId', '==', uid), limit(50)),
        )
          .then((snap) =>
            setNotifications(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) })),
            ),
          )
          .catch((e) => console.error('Failed to load notifications:', e)),
      );

      // Coupons
      tasks.push(
        getDocs(query(collection(db, 'coupons'), limit(50)))
          .then((snap) =>
            setCoupons(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CouponItem, 'id'>) }))),
          )
          .catch((e) => console.error('Failed to load coupons:', e)),
      );

      // Evaluations (judges & admins)
      if (isJudge) {
        tasks.push(
          getDocs(
            isAdmin
              ? query(collection(db, 'evaluations'), limit(100))
              : query(collection(db, 'evaluations'), where('judgeId', '==', uid), limit(100)),
          )
            .then((snap) =>
              setEvaluations(
                snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EvaluationRecord, 'id'>) })),
              ),
            )
            .catch((e) => console.error('Failed to load evaluations:', e)),
        );
      } else {
        setEvaluations([]);
      }

      // Payouts (organizers & admins)
      if (isOrganizer) {
        tasks.push(
          getDocs(
            isAdmin
              ? query(collection(db, 'payouts'), limit(100))
              : query(collection(db, 'payouts'), where('organizerId', '==', uid), limit(50)),
          )
            .then((snap) =>
              setPayouts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PayoutItem, 'id'>) }))),
            )
            .catch((e) => console.error('Failed to load payouts:', e)),
        );
      } else {
        setPayouts([]);
      }

      // Admin-only collections
      if (isAdmin) {
        tasks.push(
          getDocs(query(collection(db, 'users'), limit(150)))
            .then((snap) => setUsers(snap.docs.map((d) => d.data() as UserProfile)))
            .catch((e) => console.error('Failed to load users:', e)),
        );
        tasks.push(
          getDocs(query(collection(db, 'auditLogs'), limit(100)))
            .then((snap) =>
              setAuditLogs(
                snap.docs
                  .map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogItem, 'id'>) }))
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
              ),
            )
            .catch((e) => console.error('Failed to load auditLogs:', e)),
        );
      } else {
        setUsers([]);
        setAuditLogs([]);
      }

      // Waitlists (silently degrades if proposed rules are not deployed yet)
      tasks.push(
        getDocs(
          isAdmin
            ? query(collection(db, 'waitlists'), limit(150))
            : query(collection(db, 'waitlists'), where('userId', '==', uid), limit(50)),
        )
          .then((snap) =>
            setWaitlists(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WaitlistEntry, 'id'>) })),
            ),
          )
          .catch(() => setWaitlists([])),
      );

      // Certificates (silently degrades if proposed rules are not deployed yet)
      tasks.push(
        getDocs(
          isAdmin
            ? query(collection(db, 'certificates'), limit(200))
            : isOrganizer
              ? query(collection(db, 'certificates'), where('organizerId', '==', uid), limit(150))
              : query(collection(db, 'certificates'), where('recipientUserId', '==', uid), limit(100)),
        )
          .then((snap) =>
            setCertificates(
              snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<CertificateRecord, 'id'>) }))
                .sort((a, b) => (b.issuedAt || '').localeCompare(a.issuedAt || '')),
            ),
          )
          .catch(() => setCertificates([])),
      );

      // Certificate Audit Logs (admin/organizer only)
      if (isAdmin || isOrganizer) {
        tasks.push(
          getDocs(query(collection(db, 'certificateAuditLogs'), limit(100)))
            .then((snap) =>
              setCertificateAuditLogs(
                snap.docs
                  .map((d) => ({ id: d.id, ...(d.data() as Omit<CertificateAuditLog, 'id'>) }))
                  .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
              ),
            )
            .catch(() => setCertificateAuditLogs([])),
        );
      } else {
        setCertificateAuditLogs([]);
      }

      // Financial Ledger (admin only; degrades cleanly if proposed rules aren't deployed)
      if (isAdmin) {
        tasks.push(
          getDocs(query(collection(db, 'financialLedger'), limit(200)))
            .then((snap) =>
              setFinancialLedger(
                snap.docs
                  .map((d) => ({ id: d.id, ...(d.data() as Omit<FinancialLedgerEntry, 'id'>) }))
                  .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
              ),
            )
            .catch(() => setFinancialLedger([])),
        );
      } else {
        setFinancialLedger([]);
      }

      await Promise.all(tasks);
    } finally {
      setLoadingPrivate(false);
    }
  }, [firebaseUser, profile?.role, isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void refreshPublicData();
    void refreshPrivateData();
  }, [authReady, refreshPublicData, refreshPrivateData]);

  const addAuditLog = async (action: string, targetType: string, targetId: string, details: string) => {
    if (!firebaseUser) return;
    const id = safeId('log');
    const entry: AuditLogItem = {
      id,
      actorId: firebaseUser.uid,
      actorEmail: firebaseUser.email || '',
      action,
      targetType,
      targetId,
      details: details.slice(0, 1000),
      createdAt: new Date().toISOString(),
    };
    const { id: _ignore, ...payload } = entry;
    await setDoc(doc(db, 'auditLogs', id), payload);
    setAuditLogs((prev) => [entry, ...prev].slice(0, 100));
  };

  const addNotification = async (
    userId: string,
    title: string,
    message: string,
    type: NotificationItem['type'],
  ) => {
    if (!firebaseUser) return;
    const id = safeId('notif');
    const item: NotificationItem = {
      id,
      userId,
      title: title.slice(0, 160),
      message: message.slice(0, 600),
      type,
      read: false,
      createdAt: new Date().toISOString(),
    };
    const { id: _ignore, ...payload } = item;
    await setDoc(doc(db, 'notifications', id), payload);
    if (userId === firebaseUser.uid || isAdmin) {
      setNotifications((prev) => [item, ...prev]);
    }
  };

  const markNotificationRead = async (id: string) => {
    if (!firebaseUser) return;
    await updateDoc(doc(db, 'notifications', id), { read: true });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const createHackathon = async (
    input: Omit<Hackathon, 'id' | 'createdAt' | 'updatedAt' | 'registeredCount'>,
  ): Promise<Hackathon> => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    const now = new Date().toISOString();
    const id = safeId('hack');
    const created: Hackathon = {
      ...input,
      id,
      organizerId: isAdmin ? input.organizerId : firebaseUser.uid,
      registeredCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(doc(db, 'hackathons', id), pickHackathonFields(created));
    setHackathons((prev) => [created, ...prev]);
    await addAuditLog('HACKATHON_CREATED', 'hackathon', id, `Created "${created.title}".`).catch(() => {});
    return created;
  };

  const updateHackathon = async (id: string, patch: Partial<Hackathon>) => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    const existing = hackathons.find((h) => h.id === id);
    if (!existing) throw new Error('NOT_FOUND');
    if (!isAdmin && existing.organizerId !== firebaseUser.uid) throw new Error('FORBIDDEN');
    const updated: Hackathon = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, 'hackathons', id), pickHackathonFields(updated));
    setHackathons((prev) => prev.map((h) => (h.id === id ? updated : h)));
    await addAuditLog('HACKATHON_UPDATED', 'hackathon', id, `Updated "${updated.title}".`).catch(() => {});
  };

  const updateHackathonStatus = async (id: string, status: HackathonStatus) => {
    await updateHackathon(id, { status });
  };

  const deleteHackathon = async (id: string) => {
    if (!firebaseUser || !isAdmin) throw new Error('FORBIDDEN');
    await deleteDoc(doc(db, 'hackathons', id));
    setHackathons((prev) => prev.filter((h) => h.id !== id));
    await addAuditLog('HACKATHON_DELETED', 'hackathon', id, `Deleted hackathon ${id}.`).catch(() => {});
  };

  const createCategory = async (
    cat: Omit<CategoryItem, 'id' | 'hackathonCount'>,
  ): Promise<CategoryItem> => {
    if (!firebaseUser || !isAdmin) throw new Error('FORBIDDEN');
    const id = safeId('cat');
    const item: CategoryItem = { ...cat, id, hackathonCount: 0 };
    await setDoc(doc(db, 'categories', id), {
      slug: item.slug,
      name: item.name,
      description: item.description,
      hackathonCount: 0,
    });
    setCategories((prev) => [...prev, item]);
    await addAuditLog('CATEGORY_CREATED', 'category', id, `Created category "${item.name}".`).catch(() => {});
    return item;
  };

  const deleteCategory = async (id: string) => {
    if (!firebaseUser || !isAdmin) throw new Error('FORBIDDEN');
    await deleteDoc(doc(db, 'categories', id));
    setCategories((prev) => prev.filter((c) => c.id !== id));
    await addAuditLog('CATEGORY_DELETED', 'category', id, `Deleted category ${id}.`).catch(() => {});
  };

  const recordFreeRegistration = async (reg: RegistrationRecord) => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    if (reg.totalAmountMinor > 0 || reg.paymentProvider !== 'FREE') {
      throw new Error('PAID_PROVIDER_REQUIRED');
    }
    const duplicate = registrations.some(
      (r) =>
        r.hackathonId === reg.hackathonId &&
        r.userId === firebaseUser.uid &&
        r.status !== 'CANCELLED' &&
        r.status !== 'REFUNDED',
    );
    if (duplicate) throw new Error('ALREADY_REGISTERED');

    const hack = hackathons.find((h) => h.id === reg.hackathonId);
    if (!hack) throw new Error('NOT_FOUND');
    if (hack.maxParticipants > 0 && hack.registeredCount >= hack.maxParticipants) {
      throw new Error('CAPACITY_FULL');
    }
    if (hack.registrationDeadline && Date.parse(hack.registrationDeadline) < Date.now() - 86_400_000) {
      throw new Error('DEADLINE_PASSED');
    }

    const { id, ...raw } = reg;
    const payload: Record<string, unknown> = { ...raw };
    Object.keys(payload).forEach((k) => {
      if (payload[k] === undefined) delete payload[k];
    });
    await setDoc(doc(db, 'registrations', id), payload);
    setRegistrations((prev) => [reg, ...prev]);
    await addNotification(
      firebaseUser.uid,
      'Регистрация подтверждена',
      `Вы зарегистрированы на ${reg.hackathonTitle} (${reg.invoiceNumber}).`,
      'REGISTRATION',
    ).catch(() => {});
    await addAuditLog(
      'REGISTRATION_CONFIRMED',
      'registration',
      id,
      `${reg.userEmail} registered for ${reg.hackathonTitle} (FREE).`,
    ).catch(() => {});
  };

  // --- Authenticated server API helper for atomic capacity & certificates ---
  const callAuthedApi = useCallback(
    async <T = Record<string, unknown>>(
      url: string,
      method: 'POST' | 'GET',
      body?: Record<string, unknown>,
    ): Promise<ApiResult<T>> => {
      if (!firebaseUser) return { ok: false, status: 401, error: 'AUTH_REQUIRED' };
      const token = await getIdToken();
      if (!token) return { ok: false, status: 401, error: 'AUTH_REQUIRED' };
      try {
        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        const json = (await res.json().catch(() => ({}))) as T & { error?: string };
        if (!res.ok) {
          return {
            ok: false,
            status: res.status,
            error: json.error || 'REQUEST_FAILED',
            data: json,
          };
        }
        return { ok: true, status: res.status, data: json };
      } catch {
        return { ok: false, status: 0, error: 'NETWORK_ERROR' };
      }
    },
    [firebaseUser, getIdToken],
  );

  const registerForHackathonAtomic: DataContextValue['registerForHackathonAtomic'] = async (
    hackathonId,
    payload,
  ) => {
    const res = await callAuthedApi<{
      registration: RegistrationRecord;
      registeredCount: number;
      reservedCount: number;
      registeredTeamsCount: number;
    }>(`/api/hackathons/${encodeURIComponent(hackathonId)}/register`, 'POST', payload);
    if (res.ok && res.data) {
      setRegistrations((prev) => [res.data!.registration, ...prev]);
      setHackathons((prev) =>
        prev.map((h) =>
          h.id === hackathonId
            ? {
                ...h,
                registeredCount: res.data!.registeredCount,
                reservedCount: res.data!.reservedCount,
                registeredTeamsCount: res.data!.registeredTeamsCount,
              }
            : h,
        ),
      );
      setWaitlists((prev) =>
        prev.map((w) =>
          w.hackathonId === hackathonId && w.userId === firebaseUser?.uid
            ? { ...w, status: 'REGISTERED' }
            : w,
        ),
      );
    }
    return res;
  };

  const joinWaitlistAtomic: DataContextValue['joinWaitlistAtomic'] = async (hackathonId, payload) => {
    const res = await callAuthedApi<{ alreadyQueued: boolean; entry: WaitlistEntry }>(
      `/api/hackathons/${encodeURIComponent(hackathonId)}/waitlist`,
      'POST',
      payload,
    );
    if (res.ok && res.data?.entry) {
      const entry = res.data.entry;
      setWaitlists((prev) => {
        const exists = prev.some((w) => w.id === entry.id);
        return exists ? prev.map((w) => (w.id === entry.id ? entry : w)) : [entry, ...prev];
      });
    }
    return res;
  };

  const cancelRegistrationAtomic: DataContextValue['cancelRegistrationAtomic'] = async (
    hackathonId,
    registrationId,
  ) => {
    const res = await callAuthedApi<{
      releasedSeats: number;
      registeredCount: number;
      reservedCount: number;
      promotedUserId: string | null;
    }>(`/api/hackathons/${encodeURIComponent(hackathonId)}/cancel-registration`, 'POST', {
      registrationId,
    });
    if (res.ok && res.data) {
      setRegistrations((prev) =>
        prev.map((r) =>
          (registrationId ? r.id === registrationId : r.hackathonId === hackathonId && r.userId === firebaseUser?.uid)
            ? { ...r, status: 'CANCELLED' }
            : r,
        ),
      );
      setHackathons((prev) =>
        prev.map((h) =>
          h.id === hackathonId
            ? {
                ...h,
                registeredCount: res.data!.registeredCount,
                reservedCount: res.data!.reservedCount,
              }
            : h,
        ),
      );
    }
    return res;
  };

  const updateHackathonCapacity: DataContextValue['updateHackathonCapacity'] = async (
    hackathonId,
    payload,
  ) => {
    const res = await callAuthedApi<{ updated: Partial<Hackathon> }>(
      `/api/hackathons/${encodeURIComponent(hackathonId)}/capacity`,
      'POST',
      payload,
    );
    if (res.ok && res.data?.updated) {
      setHackathons((prev) =>
        prev.map((h) => (h.id === hackathonId ? { ...h, ...res.data!.updated } : h)),
      );
    }
    return res;
  };

  const toggleRegistrationCheckIn: DataContextValue['toggleRegistrationCheckIn'] = async (
    hackathonId,
    regId,
    checkedIn,
  ) => {
    const res = await callAuthedApi(
      `/api/hackathons/${encodeURIComponent(hackathonId)}/registrations/${encodeURIComponent(regId)}/check-in`,
      'POST',
      { checkedIn },
    );
    if (res.ok) {
      setRegistrations((prev) =>
        prev.map((r) =>
          r.id === regId
            ? { ...r, checkedIn, checkedInAt: checkedIn ? new Date().toISOString() : '' }
            : r,
        ),
      );
    }
    return res;
  };

  const decideRegistrationApproval: DataContextValue['decideRegistrationApproval'] = async (
    hackathonId,
    regId,
    decision,
  ) => {
    const res = await callAuthedApi(
      `/api/hackathons/${encodeURIComponent(hackathonId)}/registrations/${encodeURIComponent(regId)}/approve`,
      'POST',
      { decision },
    );
    if (res.ok) {
      const nextStatus = decision === 'REJECT' ? 'CANCELLED' : 'CONFIRMED';
      setRegistrations((prev) =>
        prev.map((r) => (r.id === regId ? { ...r, status: nextStatus } : r)),
      );
    }
    return res;
  };

  const verifyVolunteerHours: DataContextValue['verifyVolunteerHours'] = async (
    hackathonId,
    regId,
    attendedVerified,
    verifiedHours,
  ) => {
    const res = await callAuthedApi(
      `/api/volunteering/${encodeURIComponent(hackathonId)}/registrations/${encodeURIComponent(regId)}/verify-hours`,
      'POST',
      { attendedVerified, verifiedHours },
    );
    if (res.ok) {
      setRegistrations((prev) =>
        prev.map((r) =>
          r.id === regId
            ? {
                ...r,
                attendedVerified,
                checkedIn: attendedVerified ? true : r.checkedIn,
                verifiedHours: attendedVerified ? verifiedHours : 0,
              }
            : r,
        ),
      );
    }
    return res;
  };

  const createTestPayment: DataContextValue['createTestPayment'] = async (payload) => {
    const res = await callAuthedApi<{ payment: PaymentRecord }>(
      '/api/payments/test-create',
      'POST',
      payload,
    );
    if (res.ok && res.data?.payment) {
      setPayments((prev) => [res.data!.payment, ...prev]);
    }
    return res;
  };

  const requestPayoutAtomic: DataContextValue['requestPayoutAtomic'] = async (payload) => {
    const res = await callAuthedApi<{ payout: PayoutItem }>(
      '/api/finance/payouts',
      'POST',
      payload,
    );
    if (res.ok && res.data?.payout) {
      setPayouts((prev) => [res.data!.payout, ...prev]);
    }
    return res;
  };

  const updatePayoutStatusAtomic: DataContextValue['updatePayoutStatusAtomic'] = async (
    payoutId,
    payload,
  ) => {
    const res = await callAuthedApi<{ payout: PayoutItem }>(
      `/api/finance/payouts/${encodeURIComponent(payoutId)}/status`,
      'POST',
      payload,
    );
    if (res.ok && res.data?.payout) {
      setPayouts((prev) => prev.map((po) => (po.id === payoutId ? res.data!.payout : po)));
    }
    return res;
  };

  const issueCertificate: DataContextValue['issueCertificate'] = async (payload) => {
    const res = await callAuthedApi<{ certificate: CertificateRecord }>(
      '/api/certificates/issue',
      'POST',
      payload as unknown as Record<string, unknown>,
    );
    if (res.ok && res.data?.certificate) {
      setCertificates((prev) => [res.data!.certificate, ...prev]);
    }
    return res;
  };

  const bulkIssueCertificates: DataContextValue['bulkIssueCertificates'] = async (recipients) => {
    const res = await callAuthedApi<{
      batchId: string;
      issuedCount: number;
      skipped: { recipientUserId: string; reason: string }[];
      issued: CertificateRecord[];
    }>('/api/certificates/bulk-issue', 'POST', { recipients });
    if (res.ok && res.data?.issued?.length) {
      setCertificates((prev) => [...res.data!.issued, ...prev]);
    }
    return res;
  };

  const revokeCertificate: DataContextValue['revokeCertificate'] = async (certificateId, reason) => {
    const res = await callAuthedApi(
      `/api/certificates/${encodeURIComponent(certificateId)}/revoke`,
      'POST',
      { reason },
    );
    if (res.ok) {
      const now = new Date().toISOString();
      setCertificates((prev) =>
        prev.map((c) =>
          c.id === certificateId
            ? { ...c, status: 'REVOKED', revokedReason: reason, revokedAt: now, updatedAt: now }
            : c,
        ),
      );
    }
    return res;
  };

  const reissueCertificate: DataContextValue['reissueCertificate'] = async (
    certificateId,
    patch,
  ) => {
    const res = await callAuthedApi<{ certificate: CertificateRecord; replacedId: string }>(
      `/api/certificates/${encodeURIComponent(certificateId)}/reissue`,
      'POST',
      patch as Record<string, unknown>,
    );
    if (res.ok && res.data?.certificate) {
      const next = res.data.certificate;
      setCertificates((prev) => [
        next,
        ...prev.map((c) =>
          c.id === certificateId
            ? { ...c, status: 'REPLACED' as const, replacedByCertificateId: next.id }
            : c,
        ),
      ]);
    }
    return res;
  };

  const requestCertificateCorrection: DataContextValue['requestCertificateCorrection'] = async (
    certificateId,
    requestedName,
    reason,
  ) => {
    const res = await callAuthedApi(
      `/api/certificates/${encodeURIComponent(certificateId)}/request-correction`,
      'POST',
      { requestedName, reason },
    );
    if (res.ok) {
      setCertificates((prev) =>
        prev.map((c) =>
          c.id === certificateId
            ? {
                ...c,
                correctionRequest: {
                  requestedName,
                  reason,
                  status: 'PENDING',
                  requestedAt: new Date().toISOString(),
                },
              }
            : c,
        ),
      );
    }
    return res;
  };

  const toggleCertificateInProfile = (certificateId: string) => {
    setCertificates((prev) =>
      prev.map((c) => (c.id === certificateId ? { ...c, showInProfile: !c.showInProfile } : c)),
    );
  };

  const refundPayment = async (paymentId: string): Promise<{ ok: boolean; error?: string }> => {
    if (!firebaseUser || !isAdmin) return { ok: false, error: 'FORBIDDEN' };
    const target = payments.find((p) => p.id === paymentId);
    if (!target || target.status !== 'SUCCEEDED') return { ok: false, error: 'INVALID_STATUS' };
    const token = await getIdToken();
    if (!token) return { ok: false, error: 'AUTH_REQUIRED' };

    const res = await fetch('/api/payments/refund', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        paymentId,
        provider: target.provider,
        currentStatus: target.status,
        refundType: 'FULL',
      }),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      return { ok: false, error: errBody.error || 'REFUND_FAILED' };
    }

    const now = new Date().toISOString();
    await updateDoc(doc(db, 'payments', paymentId), { status: 'REFUNDED', refundedAt: now });
    await updateDoc(doc(db, 'registrations', target.registrationId), {
      paymentStatus: 'REFUNDED',
      status: 'REFUNDED',
      updatedAt: now,
    });
    setPayments((prev) =>
      prev.map((p) => (p.id === paymentId ? { ...p, status: 'REFUNDED', refundedAt: now } : p)),
    );
    setRegistrations((prev) =>
      prev.map((r) =>
        r.id === target.registrationId
          ? { ...r, paymentStatus: 'REFUNDED', status: 'REFUNDED', updatedAt: now }
          : r,
      ),
    );
    await addAuditLog(
      'PAYMENT_REFUNDED',
      'payment',
      paymentId,
      `Issued full refund for invoice ${target.invoiceNumber}.`,
    ).catch(() => {});
    return { ok: true };
  };

  const createTeam = async (
    input: Omit<TeamRecord, 'id' | 'inviteCode' | 'createdAt' | 'updatedAt'>,
  ): Promise<TeamRecord> => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    const now = new Date().toISOString();
    const id = safeId('team');
    const inviteCode = `${input.name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'TEAM'}-${Math.floor(1000 + Math.random() * 9000)}`;
    const created: TeamRecord = {
      ...input,
      id,
      leaderId: firebaseUser.uid,
      memberIds: Array.from(new Set([firebaseUser.uid, ...input.memberIds])),
      inviteCode,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(doc(db, 'teams', id), pickTeamFields(created));
    setTeams((prev) => [created, ...prev]);
    await addAuditLog('TEAM_CREATED', 'team', id, `Team "${created.name}" created.`).catch(() => {});
    return created;
  };

  const joinTeamByCode = async (
    inviteCode: string,
    userId: string,
  ): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser) return { ok: false, message: 'AUTH_REQUIRED' };
    const code = inviteCode.trim().toUpperCase();
    if (!code) return { ok: false, message: 'CODE_EMPTY' };

    const team = teams.find((t) => t.inviteCode.toUpperCase() === code);
    if (!team) {
      return { ok: false, message: 'TEAM_NOT_FOUND' };
    }
    try {
      const ref = doc(db, 'teams', team.id);
      const updated = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error('TEAM_NOT_FOUND');
        const data = snap.data() as TeamRecord;
        if (data.memberIds.includes(userId)) throw new Error('ALREADY_IN_TEAM');
        if (data.memberIds.length >= data.maxSize) throw new Error('TEAM_FULL');
        const nextMembers = [...data.memberIds, userId];
        const now = new Date().toISOString();
        tx.update(ref, { memberIds: nextMembers, updatedAt: now });
        return { ...data, id: team.id, memberIds: nextMembers, updatedAt: now };
      });
      setTeams((prev) => prev.map((t) => (t.id === team.id ? updated : t)));
      return { ok: true, message: updated.name };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : 'JOIN_FAILED' };
    }
  };

  const leaveTeam = async (teamId: string, userId: string): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser) return { ok: false, message: 'AUTH_REQUIRED' };
    const team = teams.find((t) => t.id === teamId);
    if (!team) return { ok: false, message: 'TEAM_NOT_FOUND' };
    if (team.leaderId === userId && team.memberIds.length > 1) {
      return { ok: false, message: 'TRANSFER_LEADERSHIP_FIRST' };
    }
    const nextMembers = team.memberIds.filter((id) => id !== userId);
    if (nextMembers.length === 0) {
      await deleteDoc(doc(db, 'teams', teamId));
      setTeams((prev) => prev.filter((t) => t.id !== teamId));
      return { ok: true, message: 'TEAM_DELETED' };
    }
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'teams', teamId), { memberIds: nextMembers, updatedAt: now });
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, memberIds: nextMembers, status: 'OPEN', updatedAt: now } : t)),
    );
    return { ok: true, message: 'LEFT_TEAM' };
  };

  const removeTeamMember = async (
    teamId: string,
    memberId: string,
  ): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser) return { ok: false, message: 'AUTH_REQUIRED' };
    const team = teams.find((t) => t.id === teamId);
    if (!team) return { ok: false, message: 'TEAM_NOT_FOUND' };
    if (team.leaderId !== firebaseUser.uid && !isAdmin) return { ok: false, message: 'FORBIDDEN' };
    if (memberId === team.leaderId) return { ok: false, message: 'CANNOT_REMOVE_LEADER' };
    const nextMembers = team.memberIds.filter((id) => id !== memberId);
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'teams', teamId), { memberIds: nextMembers, updatedAt: now });
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, memberIds: nextMembers, status: 'OPEN', updatedAt: now } : t)),
    );
    return { ok: true, message: 'MEMBER_REMOVED' };
  };

  const transferTeamLeadership = async (
    teamId: string,
    newLeaderId: string,
    newLeaderName?: string,
  ): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser || !isAdmin) {
      // Current firestore.rules locks leaderId updates to admin only
      return { ok: false, message: 'LEADER_TRANSFER_REQUIRES_ADMIN_RULES' };
    }
    const team = teams.find((t) => t.id === teamId);
    if (!team) return { ok: false, message: 'TEAM_NOT_FOUND' };
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'teams', teamId), {
      leaderId: newLeaderId,
      leaderName: newLeaderName || team.leaderName,
      updatedAt: now,
    });
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? { ...t, leaderId: newLeaderId, leaderName: newLeaderName || t.leaderName, updatedAt: now }
          : t,
      ),
    );
    return { ok: true, message: 'LEADERSHIP_TRANSFERRED' };
  };

  const getTeamMessages = useCallback(
    (teamId: string): TeamMessage[] => {
      return teamChats[teamId] ?? readTeamChat(teamId);
    },
    [teamChats],
  );

  const sendTeamMessage = async (teamId: string, text: string): Promise<TeamMessage> => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    const clean = text.trim();
    if (!clean) throw new Error('EMPTY_MESSAGE');
    const msg: TeamMessage = {
      id: safeId('msg'),
      teamId,
      senderId: firebaseUser.uid,
      senderName: profile?.displayName || firebaseUser.email || 'Member',
      text: clean.slice(0, 800),
      createdAt: new Date().toISOString(),
    };
    const next = [...(teamChats[teamId] ?? readTeamChat(teamId)), msg].slice(-100);
    setTeamChats((prev) => ({ ...prev, [teamId]: next }));
    try {
      window.localStorage.setItem(`hackarena_chat_${teamId}`, JSON.stringify(next));
    } catch {
      // ignore
    }
    return msg;
  };

  const createSubmission = async (
    input: Omit<SubmissionRecord, 'id' | 'averageScore' | 'evaluationCount' | 'createdAt' | 'updatedAt'>,
  ): Promise<SubmissionRecord> => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    const now = new Date().toISOString();
    const id = safeId('sub');
    const created: SubmissionRecord = {
      ...input,
      id,
      authorId: firebaseUser.uid,
      averageScore: 0,
      evaluationCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(doc(db, 'submissions', id), pickSubmissionFields(created));
    setSubmissions((prev) => [created, ...prev]);
    await addAuditLog('SUBMISSION_CREATED', 'submission', id, `Submitted "${created.title}".`).catch(() => {});
    return created;
  };

  const updateSubmission = async (id: string, patch: Partial<SubmissionRecord>) => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    const existing = submissions.find((s) => s.id === id);
    if (!existing) throw new Error('NOT_FOUND');
    if (!isAdmin && existing.authorId !== firebaseUser.uid) throw new Error('FORBIDDEN');

    const hack = hackathons.find((h) => h.id === existing.hackathonId);
    if (
      !isAdmin &&
      hack &&
      !hack.allowLateEdits &&
      hack.endDate &&
      Date.parse(hack.endDate) < Date.now() - 86_400_000
    ) {
      throw new Error('DEADLINE_PASSED');
    }

    const now = new Date().toISOString();
    const nextPatch: Record<string, unknown> = { updatedAt: now };
    if (patch.title !== undefined) nextPatch.title = patch.title.trim().slice(0, 140);
    if (patch.summary !== undefined) nextPatch.summary = patch.summary.trim().slice(0, 2000);
    if (patch.repoUrl !== undefined) nextPatch.repoUrl = patch.repoUrl.trim().slice(0, 300);
    if (patch.demoUrl !== undefined) nextPatch.demoUrl = patch.demoUrl.trim().slice(0, 300);
    if (patch.videoUrl !== undefined) nextPatch.videoUrl = patch.videoUrl.trim().slice(0, 300);
    if (patch.techStack !== undefined) nextPatch.techStack = patch.techStack.slice(0, 12);
    if (patch.status !== undefined) {
      nextPatch.status = patch.status === 'EVALUATED' ? 'UNDER_REVIEW' : patch.status;
    }

    await updateDoc(doc(db, 'submissions', id), nextPatch);
    setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: now } : s)));
  };

  const submitEvaluation = async (ev: Omit<EvaluationRecord, 'id' | 'createdAt'>) => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    const sub = submissions.find((s) => s.id === ev.submissionId);
    if (!sub) throw new Error('NOT_FOUND');
    if (sub.authorId === firebaseUser.uid) throw new Error('CANNOT_JUDGE_OWN_PROJECT');

    const duplicate = evaluations.find(
      (e) => e.submissionId === ev.submissionId && e.judgeId === firebaseUser.uid,
    );
    const id = duplicate ? duplicate.id : safeId('eval');
    const now = new Date().toISOString();
    const payload = {
      submissionId: ev.submissionId,
      hackathonId: ev.hackathonId,
      judgeId: firebaseUser.uid,
      judgeName: ev.judgeName,
      innovation: ev.innovation,
      technical: ev.technical,
      ux: ev.ux,
      impact: ev.impact,
      totalScore: ev.totalScore,
      comment: ev.comment.slice(0, 1000),
      createdAt: duplicate ? duplicate.createdAt : now,
    };
    await setDoc(doc(db, 'evaluations', id), payload);

    const record: EvaluationRecord = { id, ...payload };
    setEvaluations((prev) =>
      duplicate ? prev.map((e) => (e.id === id ? record : e)) : [record, ...prev],
    );

    const nextCount = duplicate ? sub.evaluationCount : sub.evaluationCount + 1;
    const prevSum = sub.averageScore * sub.evaluationCount - (duplicate ? duplicate.totalScore : 0);
    const nextAvg = Math.round(((prevSum + ev.totalScore) / Math.max(1, nextCount)) * 10) / 10;

    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === ev.submissionId
          ? { ...s, evaluationCount: nextCount, averageScore: nextAvg, status: 'UNDER_REVIEW' }
          : s,
      ),
    );
    if (isAdmin) {
      await updateDoc(doc(db, 'submissions', ev.submissionId), {
        evaluationCount: nextCount,
        averageScore: nextAvg,
        status: 'UNDER_REVIEW',
        updatedAt: now,
      }).catch(() => {});
    }
    await addAuditLog(
      duplicate ? 'EVALUATION_UPDATED' : 'EVALUATION_SUBMITTED',
      'submission',
      ev.submissionId,
      `Scored ${ev.totalScore}/100.`,
    ).catch(() => {});
  };

  const updateUserRole = async (
    uid: string,
    role: UserRole,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!firebaseUser || !isAdmin) return { ok: false, error: 'FORBIDDEN' };
    const target = users.find((u) => u.uid === uid);
    if (!target) return { ok: false, error: 'NOT_FOUND' };
    if (
      target.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
      role !== 'SUPER_ADMIN'
    ) {
      return { ok: false, error: 'OWNER_PROTECTED' };
    }
    if ((role === 'SUPER_ADMIN' || target.role === 'SUPER_ADMIN') && !isSuperAdmin) {
      return { ok: false, error: 'SUPER_ADMIN_ONLY' };
    }

    const now = new Date().toISOString();
    await updateDoc(doc(db, 'users', uid), { role, updatedAt: now });
    if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      await setDoc(doc(db, 'admins', uid), { email: target.email, createdAt: now });
    } else {
      await deleteDoc(doc(db, 'admins', uid)).catch(() => {});
    }
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role, updatedAt: now } : u)));
    await addAuditLog('USER_ROLE_CHANGED', 'user', uid, `Role updated to ${role}.`).catch(() => {});
    return { ok: true };
  };

  const updateUserStatus = async (
    uid: string,
    status: AccountStatus,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!firebaseUser || !isAdmin) return { ok: false, error: 'FORBIDDEN' };
    const target = users.find((u) => u.uid === uid);
    if (!target) return { ok: false, error: 'NOT_FOUND' };
    if (
      target.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
      (target.role === 'SUPER_ADMIN' && !isSuperAdmin)
    ) {
      return { ok: false, error: 'OWNER_PROTECTED' };
    }
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'users', uid), { status, updatedAt: now });
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, status, updatedAt: now } : u)));
    await addAuditLog('USER_STATUS_CHANGED', 'user', uid, `Account status set to ${status}.`).catch(() => {});
    return { ok: true };
  };

  const createCoupon = async (coupon: Omit<CouponItem, 'id' | 'usedCount'>): Promise<CouponItem> => {
    if (!firebaseUser || !isAdmin) throw new Error('FORBIDDEN');
    const id = safeId('cpn');
    const item: CouponItem = {
      ...coupon,
      id,
      usedCount: 0,
      code: coupon.code.trim().toUpperCase(),
    };
    const { id: _ignore, ...payload } = item;
    await setDoc(doc(db, 'coupons', id), payload);
    setCoupons((prev) => [item, ...prev]);
    await addAuditLog('COUPON_CREATED', 'coupon', id, `Created coupon ${item.code} (${item.discountPct}%).`).catch(() => {});
    return item;
  };

  const toggleCoupon = async (id: string) => {
    if (!firebaseUser || !isAdmin) throw new Error('FORBIDDEN');
    const target = coupons.find((c) => c.id === id);
    if (!target) return;
    await updateDoc(doc(db, 'coupons', id), { active: !target.active });
    setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
  };

  const createPayoutRequest = async (
    payout: Omit<PayoutItem, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
  ): Promise<PayoutItem> => {
    if (!firebaseUser) throw new Error('AUTH_REQUIRED');
    const now = new Date().toISOString();
    const id = safeId('po');
    const item: PayoutItem = {
      ...payout,
      id,
      organizerId: firebaseUser.uid,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
    };
    const { id: _ignore, ...payload } = item;
    await setDoc(doc(db, 'payouts', id), payload);
    setPayouts((prev) => [item, ...prev]);
    await addAuditLog('PAYOUT_REQUESTED', 'payout', id, `Requested payout for ${item.organizerName}.`).catch(() => {});
    return item;
  };

  const updatePayoutStatus = async (id: string, status: PayoutItem['status']) => {
    if (!firebaseUser || !isAdmin) throw new Error('FORBIDDEN');
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'payouts', id), { status, updatedAt: now });
    setPayouts((prev) => prev.map((p) => (p.id === id ? { ...p, status, updatedAt: now } : p)));
    await addAuditLog('PAYOUT_STATUS_UPDATED', 'payout', id, `Payout set to ${status}.`).catch(() => {});
  };

  const updateSettings = async (patch: Partial<PlatformSettings>) => {
    if (!firebaseUser || !isAdmin) throw new Error('FORBIDDEN');
    const next = { ...settings, ...patch };
    await setDoc(doc(db, 'platformSettings', 'global'), next);
    setSettings(next);
    await addAuditLog('SETTINGS_UPDATED', 'platformSettings', 'global', 'Updated platform settings.').catch(() => {});
  };

  // Explicit admin-triggered seeding ONLY (never auto-runs!)
  const seedInitialDataToFirestore = async (): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser || !isAdmin) {
      return { ok: false, message: 'Admin account required.' };
    }
    try {
      const existingSnap = await getDocs(query(collection(db, 'hackathons'), limit(1)));
      if (!existingSnap.empty) {
        return { ok: true, message: 'Firestore already contains hackathon records.' };
      }
      for (const h of INITIAL_HACKATHONS) {
        await setDoc(doc(db, 'hackathons', h.id), pickHackathonFields(h));
      }
      for (const c of INITIAL_CATEGORIES) {
        await setDoc(doc(db, 'categories', c.id), {
          slug: c.slug,
          name: c.name,
          description: c.description,
          hackathonCount: c.hackathonCount,
        });
      }
      await setDoc(doc(db, 'platformSettings', 'global'), settings);
      await refreshPublicData();
      return {
        ok: true,
        message: `Loaded ${INITIAL_HACKATHONS.length} hackathons and ${INITIAL_CATEGORIES.length} categories.`,
      };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : 'Seeding failed.' };
    }
  };

  return (
    <DataContext.Provider
      value={{
        hackathons,
        categories,
        registrations,
        payments,
        teams,
        submissions,
        evaluations,
        notifications,
        auditLogs,
        coupons,
        payouts,
        users,
        waitlists,
        certificates,
        certificateAuditLogs,
        financialLedger,
        systemCapabilities,
        settings,
        favorites,
        loadingPublic,
        loadingPrivate,
        dataError,
        refreshPublicData,
        refreshPrivateData,
        toggleFavorite,
        addAuditLog,
        addNotification,
        markNotificationRead,
        createHackathon,
        updateHackathon,
        updateHackathonStatus,
        deleteHackathon,
        createCategory,
        deleteCategory,
        recordFreeRegistration,
        registerForHackathonAtomic,
        joinWaitlistAtomic,
        cancelRegistrationAtomic,
        updateHackathonCapacity,
        toggleRegistrationCheckIn,
        decideRegistrationApproval,
        verifyVolunteerHours,
        createTestPayment,
        requestPayoutAtomic,
        updatePayoutStatusAtomic,
        issueCertificate,
        bulkIssueCertificates,
        revokeCertificate,
        reissueCertificate,
        requestCertificateCorrection,
        toggleCertificateInProfile,
        refundPayment,
        createTeam,
        joinTeamByCode,
        leaveTeam,
        removeTeamMember,
        transferTeamLeadership,
        getTeamMessages,
        sendTeamMessage,
        createSubmission,
        updateSubmission,
        submitEvaluation,
        updateUserRole,
        updateUserStatus,
        createCoupon,
        toggleCoupon,
        createPayoutRequest,
        updatePayoutStatus,
        updateSettings,
        seedInitialDataToFirestore,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}

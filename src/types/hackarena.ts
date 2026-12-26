import type { CurrencyCode, ParticipationType, RegistrationTier } from '../lib/pricing.ts';
import type { PaymentProvider, PaymentStatus } from '../lib/paymentAdapters.ts';

export type LanguageCode = 'en' | 'ru' | 'uz';

export type UserRole = 'USER' | 'PARTICIPANT' | 'ORGANIZER' | 'JUDGE' | 'ADMIN' | 'SUPER_ADMIN';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'BANNED';

export type HackathonStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'PUBLISHED'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type HackathonDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  username?: string;
  photoURL?: string;
  role: UserRole;
  status: AccountStatus;
  language: LanguageCode;
  country?: string;
  city?: string;
  bio?: string;
  githubUrl?: string;
  telegram?: string;
  linkedin?: string;
  portfolioUrl?: string;
  skills?: string[];
  favorites?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface HackathonScheduleItem {
  time: string;
  title: string;
  description?: string;
}

export interface HackathonTrack {
  id: string;
  title: string;
  description: string;
  prize?: string;
}

export interface HackathonFaqItem {
  question: string;
  answer: string;
}

export interface Hackathon {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  organizerId: string;
  organizerName: string;
  coverImage: string;
  status: HackathonStatus;
  location: string;
  country?: string;
  timezone?: string;
  difficulty?: HackathonDifficulty;
  format: 'Online' | 'Hybrid' | 'In-person';
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  currency: CurrencyCode;
  feeIndividualMinor: number;
  feeTeamMinor: number;
  earlyBirdDiscountPct: number;
  prizePoolMinor: number;
  maxParticipants: number;
  registeredCount: number;
  maxTeamSize: number;
  minTeamSize: number;
  rules: string;
  schedule?: HackathonScheduleItem[];
  tracks?: HackathonTrack[];
  juryIds?: string[];
  juryNames?: string[];
  faq?: HackathonFaqItem[];
  contactEmail?: string;
  allowLateEdits?: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  hackathonCount: number;
}

export interface RegistrationRecord {
  id: string;
  userId: string;
  hackathonId: string;
  hackathonTitle: string;
  userEmail: string;
  userName: string;
  participationType: ParticipationType;
  teamId?: string;
  teamName?: string;
  tier: RegistrationTier;
  couponCode?: string;
  currency: CurrencyCode;
  baseAmountMinor: number;
  discountMinor: number;
  commissionMinor: number;
  totalAmountMinor: number;
  netOrganizerMinor: number;
  paymentProvider: PaymentProvider | 'FREE';
  paymentStatus: PaymentStatus;
  paymentId?: string;
  invoiceNumber: string;
  status: 'PENDING_PAYMENT' | 'CONFIRMED' | 'CANCELLED' | 'REFUNDED';
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  hackathonId: string;
  hackathonTitle: string;
  registrationId: string;
  invoiceNumber: string;
  provider: PaymentProvider;
  mode: 'SANDBOX' | 'LIVE';
  currency: CurrencyCode;
  grossMinor: number;
  discountMinor: number;
  commissionMinor: number;
  netMinor: number;
  status: PaymentStatus;
  externalRef: string;
  idempotencyKey: string;
  createdAt: string;
  refundedAt?: string;
}

export interface TeamJoinRequest {
  id: string;
  userId: string;
  userName: string;
  message?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface TeamMessage {
  id: string;
  teamId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface TeamRecord {
  id: string;
  name: string;
  hackathonId: string;
  hackathonTitle: string;
  leaderId: string;
  leaderName: string;
  description: string;
  inviteCode: string;
  memberIds: string[];
  memberNames?: Record<string, string>;
  joinRequests?: TeamJoinRequest[];
  maxSize: number;
  status: 'OPEN' | 'FULL' | 'LOCKED';
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionRecord {
  id: string;
  hackathonId: string;
  hackathonTitle: string;
  teamId?: string;
  teamName: string;
  authorId: string;
  title: string;
  summary: string;
  coverImage?: string;
  repoUrl: string;
  demoUrl: string;
  videoUrl: string;
  deckUrl?: string;
  techStack: string[];
  status: 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'EVALUATED' | 'FINALIST' | 'WINNER';
  averageScore: number;
  evaluationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface EvaluationRecord {
  id: string;
  submissionId: string;
  hackathonId: string;
  judgeId: string;
  judgeName: string;
  innovation: number;
  technical: number;
  ux: number;
  impact: number;
  totalScore: number;
  comment: string;
  finalized?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'REGISTRATION' | 'PAYMENT' | 'TEAM' | 'DEADLINE' | 'SYSTEM' | 'RESULT';
  read: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface CouponItem {
  id: string;
  code: string;
  discountPct: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  description: string;
  expiresAt: string;
}

export interface PayoutItem {
  id: string;
  organizerId: string;
  organizerName: string;
  currency: CurrencyCode;
  amountMinor: number;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
  method: string;
  reference: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettings {
  platformName: string;
  commissionPct: number;
  defaultCurrency: CurrencyCode;
  maintenanceMode: boolean;
  allowRegistrations: boolean;
  supportedLanguages: LanguageCode[];
  announcement: string;
}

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

export type EventType = 'HACKATHON' | 'VOLUNTEERING';

export interface PublicProfileSettings {
  isPublic?: boolean;
  showBio?: boolean;
  showSkills?: boolean;
  showLinks?: boolean;
  showHackathons?: boolean;
  showVolunteering?: boolean;
  showHours?: boolean;
  showCertificates?: boolean;
  showProjects?: boolean;
  showAchievements?: boolean;
}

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
  publicProfileSettings?: PublicProfileSettings;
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
  unlimitedParticipants?: boolean;
  maxTeams?: number;
  registeredTeamsCount?: number;
  registeredCount: number;
  reservedCount?: number;
  participationMode?: 'INDIVIDUAL' | 'TEAM' | 'BOTH';
  registrationOpenDate?: string;
  waitlistEnabled?: boolean;
  approvalMode?: 'AUTO' | 'MANUAL';
  reservationTtlMinutes?: number;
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
  certificateEnabled?: boolean;
  certificateRequirements?: CertificateRequirement[];
  certificateDefaultType?: CertificateType;
  certificateTemplateId?: string;
  certificateOrganizationName?: string;
  certificateOrganizationLogoUrl?: string;
  certificateSignatoryName?: string;
  certificateSignatoryTitle?: string;
  certificateSignatorySignatureUrl?: string;
  certificateIssueDate?: string;
  verifiedDuration?: string;
  city?: string;
  // Volunteering extensions (backward-compatible optional fields)
  eventType?: EventType;
  volunteerCategory?: string;
  requirements?: string;
  minAge?: number;
  address?: string;
  volunteerHours?: number;
  responsibilities?: string;
  participationTerms?: string;
  contactInfo?: string;
  autoCloseRegistration?: boolean;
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
  legalNameLatin?: string;
  participationType: ParticipationType;
  participantCount?: number;
  teamId?: string;
  teamName?: string;
  teamMemberIds?: string[];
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
  status: 'PENDING_PAYMENT' | 'PENDING_APPROVAL' | 'CONFIRMED' | 'CANCELLED' | 'REFUNDED';
  checkedIn?: boolean;
  checkedInAt?: string;
  reservationId?: string;
  reservationExpiresAt?: string;
  waitlistPromoted?: boolean;
  eventType?: EventType;
  commissionPctApplied?: number;
  attendedVerified?: boolean;
  verifiedHours?: number;
  hoursVerifiedAt?: string;
  hoursVerifiedBy?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  hackathonId: string;
  hackathonTitle: string;
  organizerId?: string;
  registrationId: string;
  invoiceNumber: string;
  provider: PaymentProvider;
  mode: 'SANDBOX' | 'TEST' | 'LIVE';
  currency: CurrencyCode;
  grossMinor: number;
  discountMinor: number;
  commissionPctApplied?: number;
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
  type: 'REGISTRATION' | 'PAYMENT' | 'TEAM' | 'DEADLINE' | 'SYSTEM' | 'RESULT' | 'WAITLIST' | 'CERTIFICATE';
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

export interface PayoutHistoryEntry {
  status: PayoutItem['status'];
  actorId: string;
  actorEmail?: string;
  note?: string;
  transactionNumber?: string;
  createdAt: string;
}

export interface PayoutItem {
  id: string;
  organizerId: string;
  organizerName: string;
  currency: CurrencyCode;
  amountMinor: number;
  mode?: 'TEST' | 'LIVE';
  status: 'PENDING' | 'APPROVED' | 'PROCESSING' | 'PAID' | 'REJECTED' | 'CANCELLED';
  method: string;
  reference: string;
  transactionNumber?: string;
  rejectionReason?: string;
  payoutDetailsSummary?: string;
  statusHistory?: PayoutHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface FinancialLedgerEntry {
  id: string;
  eventType:
    | 'PAYMENT_SUCCEEDED'
    | 'PAYMENT_REFUNDED'
    | 'PAYOUT_REQUESTED'
    | 'PAYOUT_APPROVED'
    | 'PAYOUT_PROCESSING'
    | 'PAYOUT_PAID'
    | 'PAYOUT_REJECTED'
    | 'PAYOUT_CANCELLED'
    | 'COMMISSION_UPDATED';
  mode: 'TEST' | 'LIVE';
  actorId: string;
  actorEmail: string;
  organizerId?: string;
  referenceId: string;
  currency: CurrencyCode;
  amountMinor: number;
  commissionPctApplied?: number;
  details: string;
  createdAt: string;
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

// --- Capacity, Waitlist & Seat Reservations ---
export interface WaitlistEntry {
  id: string;
  hackathonId: string;
  hackathonTitle: string;
  userId: string;
  userName: string;
  userEmail: string;
  participationType: ParticipationType;
  seatCount: number;
  teamName?: string;
  position: number;
  status: 'WAITING' | 'NOTIFIED' | 'REGISTERED' | 'CANCELLED' | 'EXPIRED';
  notifiedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SeatReservation {
  id: string;
  hackathonId: string;
  registrationId: string;
  userId: string;
  seatCount: number;
  teamCount: number;
  status: 'ACTIVE' | 'CONVERTED' | 'EXPIRED' | 'RELEASED';
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

// --- Certificates (Design #03: Modern International) ---
export type CertificateType =
  | 'PARTICIPATION'
  | 'COMPLETION'
  | 'ACHIEVEMENT'
  | 'EXCELLENCE'
  | 'VOLUNTEER'
  | 'APPRECIATION'
  | 'FIRST_PLACE'
  | 'SECOND_PLACE'
  | 'THIRD_PLACE'
  | 'FINALIST'
  | 'MENTOR'
  | 'JUDGE'
  | 'ORGANIZER';

export type CertificateStatus = 'VERIFIED' | 'REVOKED' | 'REPLACED';

export type CertificateRequirement =
  | 'CHECKED_IN'
  | 'PROJECT_SUBMITTED'
  | 'EVENT_COMPLETED'
  | 'FINALIST'
  | 'WINNER'
  | 'MANUAL_APPROVAL';

export interface CertificateTemplate {
  id: string;
  hackathonId: string;
  organizerId: string;
  organizationName: string;
  organizationLogoUrl?: string;
  signatoryName: string;
  signatoryTitle: string;
  signatorySignatureUrl?: string;
  signatoryConsent: boolean;
  defaultType: CertificateType;
  requirements: CertificateRequirement[];
  issueDate: string;
  verifiedDuration?: string;
  updatedAt: string;
}

export interface CertificateCorrectionRequest {
  requestedName: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedAt: string;
  resolvedAt?: string;
}

export interface CertificateRecord {
  id: string;
  certificateNumber: string; // e.g. HA-2027-A7K9M2PX
  publicVerificationId: string; // Unpredictable 24-char public URL token
  hackathonId: string;
  hackathonTitle: string;
  organizerId: string;
  organizerName: string;
  organizationLogoUrl?: string;
  recipientUserId: string;
  recipientFullName: string; // Confirmed Latin spelling snapshot
  recipientRole: string;
  projectName?: string;
  city?: string;
  country?: string;
  startDate: string;
  endDate: string;
  verifiedDuration?: string;
  issueDate: string;
  type: CertificateType;
  achievementText?: string;
  authorizedSignatoryName: string;
  authorizedSignatoryTitle?: string;
  signatureImageUrl?: string;
  verificationUrl: string;
  status: CertificateStatus;
  publishRecipientName: boolean;
  publishProjectName: boolean;
  showInProfile?: boolean;
  eligibilityReason: CertificateRequirement;
  revokedReason?: string;
  revokedAt?: string;
  replacesCertificateId?: string;
  replacedByCertificateId?: string;
  batchId?: string;
  correctionRequest?: CertificateCorrectionRequest;
  issuedByUserId: string;
  issuedAt: string;
  updatedAt: string;
}

export interface CertificateAuditLog {
  id: string;
  certificateId: string;
  certificateNumber: string;
  hackathonId: string;
  actorId: string;
  actorEmail: string;
  action: 'ISSUED' | 'BULK_ISSUED' | 'REVOKED' | 'REISSUED' | 'CORRECTION_REQUESTED' | 'CORRECTION_RESOLVED';
  reason?: string;
  batchId?: string;
  createdAt: string;
}

export interface PublicCertificateVerification {
  status: CertificateStatus | 'NOT_FOUND';
  certificateNumber?: string;
  publicVerificationId?: string;
  recipientName?: string;
  type?: CertificateType;
  typeHeading?: string;
  hackathonTitle?: string;
  organizerName?: string;
  organizationLogoUrl?: string;
  startDate?: string;
  endDate?: string;
  verifiedDuration?: string;
  issueDate?: string;
  achievementText?: string;
  projectName?: string;
  city?: string;
  country?: string;
  recipientRole?: string;
  authorizedSignatoryName?: string;
  authorizedSignatoryTitle?: string;
  revokedReason?: string;
  replacedByCertificateNumber?: string;
  replacedByPublicId?: string;
  verificationUrl?: string;
}

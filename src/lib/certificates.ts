import type {
  CertificateRecord,
  CertificateRequirement,
  CertificateType,
} from '../types/hackarena.ts';

export interface CertificateTypeMeta {
  id: CertificateType;
  labelRu: string;
  labelEn: string;
  labelUz: string;
  headingLine1: string;
  headingLine2: string;
  leadText: string;
  defaultAchievement: string;
  defaultRole: string;
}

export const CERTIFICATE_TYPES: CertificateTypeMeta[] = [
  {
    id: 'PARTICIPATION',
    labelRu: 'Сертификат участника',
    labelEn: 'Certificate of Participation',
    labelUz: 'Ishtirok sertifikati',
    headingLine1: 'CERTIFICATE OF',
    headingLine2: 'PARTICIPATION',
    leadText: 'participated in the',
    defaultAchievement: 'Verified Participation',
    defaultRole: 'Participant',
  },
  {
    id: 'COMPLETION',
    labelRu: 'Сертификат завершения',
    labelEn: 'Certificate of Completion',
    labelUz: 'Yakunlash sertifikati',
    headingLine1: 'CERTIFICATE OF',
    headingLine2: 'COMPLETION',
    leadText: 'successfully completed the',
    defaultAchievement: 'Successful Program Completion',
    defaultRole: 'Participant',
  },
  {
    id: 'ACHIEVEMENT',
    labelRu: 'Сертификат достижения',
    labelEn: 'Certificate of Achievement',
    labelUz: 'Yutuq sertifikati',
    headingLine1: 'CERTIFICATE OF',
    headingLine2: 'ACHIEVEMENT',
    leadText: 'achieved notable recognition in the',
    defaultAchievement: 'Verified Achievement',
    defaultRole: 'Participant',
  },
  {
    id: 'EXCELLENCE',
    labelRu: 'Сертификат отличия',
    labelEn: 'Certificate of Excellence',
    labelUz: "A’lochilik sertifikati",
    headingLine1: 'CERTIFICATE OF',
    headingLine2: 'EXCELLENCE',
    leadText: 'demonstrated outstanding excellence in the',
    defaultAchievement: 'Excellence in Engineering & Innovation',
    defaultRole: 'Participant',
  },
  {
    id: 'VOLUNTEER',
    labelRu: 'Сертификат волонтёра',
    labelEn: 'Volunteer Certificate',
    labelUz: 'Volontyorlik sertifikati',
    headingLine1: 'VOLUNTEER',
    headingLine2: 'CERTIFICATE',
    leadText: 'contributed verified volunteer service at the',
    defaultAchievement: 'Verified Volunteer Service',
    defaultRole: 'Volunteer',
  },
  {
    id: 'APPRECIATION',
    labelRu: 'Благодарственный сертификат',
    labelEn: 'Certificate of Appreciation',
    labelUz: 'Minnatdorchilik sertifikati',
    headingLine1: 'CERTIFICATE OF',
    headingLine2: 'APPRECIATION',
    leadText: 'is gratefully recognized for dedicated support at the',
    defaultAchievement: 'Community Impact & Appreciation',
    defaultRole: 'Volunteer',
  },
  {
    id: 'FIRST_PLACE',
    labelRu: '1 место (Победитель)',
    labelEn: 'First Place Winner',
    labelUz: "1-o‘rin g‘olibi",
    headingLine1: 'FIRST PLACE',
    headingLine2: 'WINNER',
    leadText: 'won First Place at the',
    defaultAchievement: '1st Place Winner',
    defaultRole: 'Winning Team Member',
  },
  {
    id: 'SECOND_PLACE',
    labelRu: '2 место (Победитель)',
    labelEn: 'Second Place Winner',
    labelUz: "2-o‘rin g‘olibi",
    headingLine1: 'SECOND PLACE',
    headingLine2: 'WINNER',
    leadText: 'won Second Place at the',
    defaultAchievement: '2nd Place Winner',
    defaultRole: 'Winning Team Member',
  },
  {
    id: 'THIRD_PLACE',
    labelRu: '3 место (Победитель)',
    labelEn: 'Third Place Winner',
    labelUz: "3-o‘rin g‘olibi",
    headingLine1: 'THIRD PLACE',
    headingLine2: 'WINNER',
    leadText: 'won Third Place at the',
    defaultAchievement: '3rd Place Winner',
    defaultRole: 'Winning Team Member',
  },
  {
    id: 'FINALIST',
    labelRu: 'Сертификат финалиста',
    labelEn: 'Finalist Certificate',
    labelUz: 'Finalchi sertifikati',
    headingLine1: 'FINALIST',
    headingLine2: 'CERTIFICATE',
    leadText: 'advanced as an official Finalist in the',
    defaultAchievement: 'Official Finalist',
    defaultRole: 'Finalist',
  },
  {
    id: 'MENTOR',
    labelRu: 'Сертификат ментора',
    labelEn: 'Mentor Certificate',
    labelUz: 'Mentor sertifikati',
    headingLine1: 'MENTOR',
    headingLine2: 'CERTIFICATE',
    leadText: 'contributed as an official Mentor at the',
    defaultAchievement: 'Verified Mentorship Contribution',
    defaultRole: 'Mentor',
  },
  {
    id: 'JUDGE',
    labelRu: 'Сертификат члена жюри',
    labelEn: 'Judge Certificate',
    labelUz: 'Hakam sertifikati',
    headingLine1: 'JUDGE',
    headingLine2: 'CERTIFICATE',
    leadText: 'served as an official Jury Member for the',
    defaultAchievement: 'Verified Jury Evaluation Service',
    defaultRole: 'Judge',
  },
  {
    id: 'ORGANIZER',
    labelRu: 'Сертификат организатора',
    labelEn: 'Organizer Certificate',
    labelUz: 'Tashkilotchi sertifikati',
    headingLine1: 'ORGANIZER',
    headingLine2: 'CERTIFICATE',
    leadText: 'served on the Organizing Committee of the',
    defaultAchievement: 'Event Organization Leadership',
    defaultRole: 'Organizer',
  },
];

export const CERTIFICATE_TYPE_MAP: Record<CertificateType, CertificateTypeMeta> = Object.fromEntries(
  CERTIFICATE_TYPES.map((m) => [m.id, m]),
) as Record<CertificateType, CertificateTypeMeta>;

export const CERTIFICATE_REQUIREMENT_LABELS: Record<
  CertificateRequirement,
  { ru: string; en: string; uz: string }
> = {
  CHECKED_IN: { ru: 'Подтверждённое присутствие', en: 'Verified attendance', uz: 'Tasdiqlangan ishtirok' },
  PROJECT_SUBMITTED: { ru: 'Подтверждённая отправка проекта', en: 'Verified project submission', uz: 'Tasdiqlangan loyiha' },
  EVENT_COMPLETED: { ru: 'Успешное завершение хакатона', en: 'Hackathon completed', uz: 'Xakaton yakunlangan' },
  FINALIST: { ru: 'Выход в финал', en: 'Reached finals', uz: 'Finalga chiqqan' },
  WINNER: { ru: 'Призовое место', en: 'Award winner', uz: "Sovrinli o‘rin" },
  MANUAL_APPROVAL: { ru: 'Ручное подтверждение организатором', en: 'Manual organizer approval', uz: 'Tashkilotchi tasdig‘i' },
};

const SAFE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomFromAlphabet(len: number): string {
  const bytes = new Uint8Array(len);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += SAFE_ALPHABET[bytes[i] % SAFE_ALPHABET.length];
  }
  return out;
}

export function generateCertificateNumber(year = new Date().getUTCFullYear()): string {
  return `HA-${year}-${randomFromAlphabet(8)}`;
}

export function generatePublicVerificationId(): string {
  return `v_${randomFromAlphabet(22).toLowerCase()}`;
}

export function buildVerificationUrl(publicBaseUrl: string, publicVerificationId: string): string {
  const cleanBase = (publicBaseUrl || 'https://hackarena.uz').replace(/\/+$/, '');
  return `${cleanBase}/verify/${encodeURIComponent(publicVerificationId)}`;
}

export function buildLinkedInAddCertUrl(cert: {
  title: string;
  organizationName: string;
  issueDate: string;
  certificateNumber: string;
  verificationUrl: string;
}): string {
  const ts = Date.parse(cert.issueDate || '');
  const d = Number.isNaN(ts) ? new Date() : new Date(ts);
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: cert.title,
    organizationName: cert.organizationName || 'HackArena',
    issueYear: String(d.getUTCFullYear()),
    issueMonth: String(d.getUTCMonth() + 1),
    certId: cert.certificateNumber,
    certUrl: cert.verificationUrl,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function validateLatinLegalName(name: string): { ok: boolean; normalized: string; error?: string } {
  const normalized = name.trim().replace(/\s+/g, ' ');
  if (normalized.length < 2 || normalized.length > 100) {
    return { ok: false, normalized, error: 'INVALID_LENGTH' };
  }
  // Allow Latin letters including international diacritics, apostrophes, hyphens, periods, spaces
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿĀ-žʻ‘’'`\-\.\s]+$/.test(normalized)) {
    return { ok: false, normalized, error: 'LATIN_REQUIRED' };
  }
  return { ok: true, normalized };
}

export interface EligibilityCheckInput {
  requirements: CertificateRequirement[];
  checkedIn?: boolean;
  hasSubmittedProject?: boolean;
  eventCompleted?: boolean;
  isFinalist?: boolean;
  isWinner?: boolean;
  manualApproval?: boolean;
}

/**
 * Strictly forbids issuing certificates solely for creating an account or registering.
 * At least one verified condition matching organizer rules must be satisfied.
 */
export function checkCertificateEligibility(input: EligibilityCheckInput): {
  eligible: boolean;
  matchedReason?: CertificateRequirement;
} {
  const reqs = input.requirements && input.requirements.length > 0 ? input.requirements : [];
  if (reqs.length === 0) return { eligible: false };

  for (const r of reqs) {
    if (r === 'CHECKED_IN' && input.checkedIn) return { eligible: true, matchedReason: r };
    if (r === 'PROJECT_SUBMITTED' && input.hasSubmittedProject) return { eligible: true, matchedReason: r };
    if (r === 'EVENT_COMPLETED' && input.eventCompleted) return { eligible: true, matchedReason: r };
    if (r === 'FINALIST' && input.isFinalist) return { eligible: true, matchedReason: r };
    if (r === 'WINNER' && input.isWinner) return { eligible: true, matchedReason: r };
    if (r === 'MANUAL_APPROVAL' && input.manualApproval) return { eligible: true, matchedReason: r };
  }
  return { eligible: false };
}

export function formatCertDateEn(isoDate?: string): string {
  if (!isoDate) return '';
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(ts));
}

export function formatCertDateRangeEn(startIso?: string, endIso?: string): string {
  if (!startIso) return '';
  const s = Date.parse(startIso);
  if (Number.isNaN(s)) return startIso;
  const e = endIso ? Date.parse(endIso) : NaN;
  const sd = new Date(s);
  if (Number.isNaN(e)) return formatCertDateEn(startIso);
  const ed = new Date(e);
  if (sd.getUTCFullYear() === ed.getUTCFullYear() && sd.getUTCMonth() === ed.getUTCMonth()) {
    const month = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(ed);
    return `${month} ${sd.getUTCDate()} – ${ed.getUTCDate()}, ${ed.getUTCFullYear()}`;
  }
  return `${formatCertDateEn(startIso)} – ${formatCertDateEn(endIso)}`;
}

function escapeXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) current = w;
    else if (current.length + 1 + w.length <= maxChars) current += ` ${w}`;
    else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface CertificateRenderData {
  certificateNumber: string;
  recipientFullName: string;
  type: CertificateType;
  hackathonTitle: string;
  organizerName: string;
  organizationLogoUrl?: string;
  projectName?: string;
  recipientRole?: string;
  city?: string;
  country?: string;
  startDate: string;
  endDate: string;
  verifiedDuration?: string;
  issueDate: string;
  authorizedSignatoryName: string;
  authorizedSignatoryTitle?: string;
  signatureImageUrl?: string;
  verificationUrl: string;
  qrDataUrl?: string;
  status?: CertificateRecord['status'];
}

/**
 * Programmatic vector SVG renderer — Design #03: Modern International
 * Aspect Ratio: A4 Landscape 297 × 210 mm (viewBox 1188 × 840)
 * Palette: White #FFFFFF, Navy #0A1733, Royal Blue #155EEF, Sky #38BDF8, Ice #BAE6FD
 * Zero dark backgrounds, zero neon, zero SAMPLE watermark, zero fake seals.
 */
export function renderCertificateSvg(data: CertificateRenderData): string {
  const meta = CERTIFICATE_TYPE_MAP[data.type] || CERTIFICATE_TYPE_MAP.PARTICIPATION;
  const nameLen = data.recipientFullName.length;
  const nameSize = nameLen > 34 ? 32 : nameLen > 24 ? 40 : 48;
  const eventLines = wrapTextLines(data.hackathonTitle, 44).slice(0, 2);
  const eventFontSize = eventLines.length > 1 || data.hackathonTitle.length > 34 ? 22 : 26;
  const dateLine = formatCertDateRangeEn(data.startDate, data.endDate);
  const locParts = [data.city, data.country].filter(Boolean).join(', ');
  const issueFormatted = formatCertDateEn(data.issueDate);

  // Build optional metadata rows cleanly (hide empty fields)
  const metaRows: string[] = [];
  if (data.projectName) metaRows.push(`Project: ${data.projectName}`);
  if (data.recipientRole) metaRows.push(`Role: ${data.recipientRole}`);
  const metaLine = metaRows.join('   •   ');

  const locDateParts = [locParts, dateLine].filter(Boolean).join('   |   ');
  const durIssueParts = [
    data.verifiedDuration ? `Duration: ${data.verifiedDuration}` : '',
    issueFormatted ? `Issued on: ${issueFormatted}` : '',
  ]
    .filter(Boolean)
    .join('   |   ');

  const orgLogoTag =
    data.organizationLogoUrl && /^(https?:|data:image\/)/.test(data.organizationLogoUrl)
      ? `<image href="${escapeXml(data.organizationLogoUrl)}" x="242" y="42" width="140" height="44" preserveAspectRatio="xMinYMid meet" />`
      : `<text x="242" y="70" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="13" font-weight="600" fill="#475569">${escapeXml(data.organizerName)}</text>`;

  const sigImgTag =
    data.signatureImageUrl && /^(https?:|data:image\/)/.test(data.signatureImageUrl)
      ? `<image href="${escapeXml(data.signatureImageUrl)}" x="76" y="646" width="170" height="46" preserveAspectRatio="xMinYMax meet" />`
      : '';

  const qrTag =
    data.qrDataUrl && data.qrDataUrl.startsWith('data:image/')
      ? `<rect x="978" y="628" width="128" height="128" rx="8" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2" />
         <image href="${escapeXml(data.qrDataUrl)}" x="986" y="636" width="112" height="112" />`
      : `<rect x="978" y="628" width="128" height="128" rx="8" fill="#F8FAFC" stroke="#BAE6FD" stroke-width="2" />
         <text x="1042" y="698" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="11" fill="#64748B">QR</text>`;

  const statusRibbon =
    data.status === 'REVOKED'
      ? `<g transform="translate(880, 44)">
           <rect width="226" height="32" rx="6" fill="#FEE2E2" stroke="#DC2626" stroke-width="1.5" />
           <text x="113" y="21" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="1.6" fill="#B91C1C">REVOKED</text>
         </g>`
      : data.status === 'REPLACED'
        ? `<g transform="translate(880, 44)">
             <rect width="226" height="32" rx="6" fill="#FEF3C7" stroke="#D97706" stroke-width="1.5" />
             <text x="113" y="21" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="1.6" fill="#B45309">REPLACED</text>
           </g>`
        : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1188 840" width="1188" height="840" role="img" aria-label="${escapeXml(meta.labelEn)} — ${escapeXml(data.recipientFullName)}">
  <defs>
    <linearGradient id="haBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#155EEF" />
      <stop offset="100%" stop-color="#0A3DB8" />
    </linearGradient>
    <linearGradient id="haSkyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#155EEF" />
    </linearGradient>
    <linearGradient id="haIceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#BAE6FD" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.25" />
    </linearGradient>
  </defs>

  <!-- Crisp A4 Landscape White Background -->
  <rect width="1188" height="840" fill="#FFFFFF" />

  <!-- Subtle outer architectural border -->
  <rect x="24" y="24" width="1140" height="792" fill="none" stroke="#E2E8F0" stroke-width="1.5" />

  <!-- Right-side Modern International blue geometric shapes -->
  <polygon points="880,0 1188,0 1188,520 960,260" fill="url(#haBlueGrad)" opacity="0.96" />
  <polygon points="990,0 1188,0 1188,360" fill="url(#haSkyGrad)" opacity="0.55" />
  <polygon points="830,190 1055,395 920,560" fill="#38BDF8" opacity="0.16" />
  <polygon points="1030,360 1188,240 1188,690" fill="#BAE6FD" opacity="0.5" />
  <polygon points="960,520 1188,430 1188,840 1060,840" fill="#155EEF" opacity="0.12" />
  <polygon points="900,840 1188,640 1188,840" fill="#BAE6FD" opacity="0.35" />

  <!-- Bottom-left sky-blue geometric accents -->
  <polygon points="0,680 185,840 0,840" fill="#BAE6FD" opacity="0.55" />
  <polygon points="0,745 120,840 0,840" fill="#38BDF8" opacity="0.45" />
  <polygon points="85,840 245,840 140,770" fill="#155EEF" opacity="0.12" />

  <!-- Subtle top-left accent bar -->
  <rect x="76" y="42" width="42" height="5" rx="2.5" fill="#155EEF" />

  <!-- Brand Logo: // HackArena -->
  <g transform="translate(76, 56)">
    <polygon points="0,20 9,0 14,0 5,20" fill="#38BDF8" />
    <polygon points="10,20 19,0 24,0 15,20" fill="#155EEF" />
    <text x="32" y="17" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="22" font-weight="800" fill="#0A1733" letter-spacing="-0.4">HackArena</text>
  </g>
  <line x1="226" y1="50" x2="226" y2="82" stroke="#CBD5E1" stroke-width="1.5" />
  ${orgLogoTag}
  ${statusRibbon}

  <!-- Main Heading -->
  <text x="76" y="176" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="44" font-weight="800" fill="#0A1733" letter-spacing="1.2">${escapeXml(meta.headingLine1)}</text>
  <text x="76" y="226" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="44" font-weight="800" fill="#155EEF" letter-spacing="1.2">${escapeXml(meta.headingLine2)}</text>
  <line x1="76" y1="252" x2="240" y2="252" stroke="#38BDF8" stroke-width="3" />

  <!-- Certifies statement -->
  <text x="76" y="302" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="16" font-weight="500" fill="#475569" letter-spacing="0.4">This certifies that</text>

  <!-- Participant Full Name (highlighted royal blue) -->
  <text x="76" y="366" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="${nameSize}" font-weight="800" fill="#155EEF" letter-spacing="-0.5">${escapeXml(data.recipientFullName)}</text>
  <line x1="76" y1="388" x2="780" y2="388" stroke="#BAE6FD" stroke-width="1.5" />

  <!-- Achievement Lead & Event -->
  <text x="76" y="426" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="16" font-weight="500" fill="#475569">${escapeXml(meta.leadText)}</text>
  ${eventLines
    .map(
      (line, idx) =>
        `<text x="76" y="${462 + idx * (eventFontSize + 8)}" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="${eventFontSize}" font-weight="700" fill="#0A1733">${escapeXml(line)}</text>`,
    )
    .join('\n  ')}
  <text x="76" y="${462 + eventLines.length * (eventFontSize + 8) + 6}" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="15" font-weight="500" fill="#475569">organized by <tspan font-weight="700" fill="#0A1733">${escapeXml(data.organizerName)}</tspan></text>

  <!-- Optional confirmed metadata -->
  ${
    metaLine
      ? `<text x="76" y="544" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="14" font-weight="600" fill="#0A1733">${escapeXml(metaLine)}</text>`
      : ''
  }
  ${
    locDateParts
      ? `<text x="76" y="572" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="13" font-weight="500" fill="#475569">${escapeXml(locDateParts)}</text>`
      : ''
  }
  ${
    durIssueParts
      ? `<text x="76" y="596" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="13" font-weight="500" fill="#475569">${escapeXml(durIssueParts)}</text>`
      : ''
  }

  <!-- Bottom Signatory & Metadata -->
  <line x1="76" y1="620" x2="930" y2="620" stroke="#E2E8F0" stroke-width="1" />

  ${sigImgTag}
  <line x1="76" y1="696" x2="320" y2="696" stroke="#0A1733" stroke-width="1.2" />
  <text x="76" y="718" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#0A1733">${escapeXml(data.authorizedSignatoryName)}</text>
  <text x="76" y="737" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="12" font-weight="500" fill="#475569">${escapeXml(data.authorizedSignatoryTitle || 'Event Organizer')}</text>

  <!-- Certificate ID Block -->
  <text x="380" y="690" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="11" font-weight="600" letter-spacing="1.2" fill="#64748B">CERTIFICATE ID</text>
  <text x="380" y="714" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700" fill="#0A1733">${escapeXml(data.certificateNumber)}</text>
  <text x="380" y="737" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="11" fill="#64748B">Verify authenticity:</text>
  <text x="380" y="754" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="11" font-weight="600" fill="#155EEF">${escapeXml(data.verificationUrl)}</text>

  <!-- Real Scannable QR Code -->
  ${qrTag}
  <text x="1042" y="776" text-anchor="middle" font-family="Inter, Manrope, Helvetica, Arial, sans-serif" font-size="10" font-weight="600" letter-spacing="1" fill="#0A1733">SCAN TO VERIFY</text>
</svg>`;
}

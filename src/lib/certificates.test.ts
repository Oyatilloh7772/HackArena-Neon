import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CERTIFICATE_TYPES,
  buildLinkedInAddCertUrl,
  buildVerificationUrl,
  checkCertificateEligibility,
  generateCertificateNumber,
  generatePublicVerificationId,
  renderCertificateSvg,
  validateLatinLegalName,
} from './certificates.ts';
import { generateCertificatePdfBytes } from './certificatePdf.ts';

test('supports all 13 required international certificate types including volunteering', () => {
  assert.equal(CERTIFICATE_TYPES.length, 13);
  const ids = new Set(CERTIFICATE_TYPES.map((t) => t.id));
  for (const required of [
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
    'VOLUNTEER',
    'APPRECIATION',
  ]) {
    assert.equal(ids.has(required as (typeof CERTIFICATE_TYPES)[number]['id']), true);
  }
});

test('generates unique certificate numbers and public verification tokens', () => {
  const numSet = new Set<string>();
  const idSet = new Set<string>();
  for (let i = 0; i < 50; i++) {
    const num = generateCertificateNumber(2027);
    assert.match(num, /^HA-2027-[2-9A-HJ-NP-Z]{8}$/);
    numSet.add(num);

    const token = generatePublicVerificationId();
    assert.match(token, /^v_[2-9a-hj-np-z]{22}$/);
    idSet.add(token);
  }
  assert.equal(numSet.size, 50);
  assert.equal(idSet.size, 50);
});

test('strictly refuses issuing certificates for account/registration alone', () => {
  const refused = checkCertificateEligibility({
    requirements: ['CHECKED_IN', 'PROJECT_SUBMITTED', 'EVENT_COMPLETED'],
    checkedIn: false,
    hasSubmittedProject: false,
    eventCompleted: false,
    isFinalist: false,
    isWinner: false,
    manualApproval: false,
  });
  assert.equal(refused.eligible, false);

  const emptyReqs = checkCertificateEligibility({
    requirements: [],
    checkedIn: true,
    hasSubmittedProject: true,
  });
  assert.equal(emptyReqs.eligible, false);

  const allowedProject = checkCertificateEligibility({
    requirements: ['PROJECT_SUBMITTED'],
    hasSubmittedProject: true,
  });
  assert.equal(allowedProject.eligible, true);
  assert.equal(allowedProject.matchedReason, 'PROJECT_SUBMITTED');
});

test('validates Latin legal names and builds verification & LinkedIn URLs', () => {
  assert.equal(validateLatinLegalName('Alisher Karimov').ok, true);
  assert.equal(validateLatinLegalName("O'tkirbek Jo‘rayev").ok, true);
  assert.equal(validateLatinLegalName('Алишер Каримов').ok, false);
  assert.equal(validateLatinLegalName('A').ok, false);

  const url = buildVerificationUrl('https://hackarena.example.com/', 'v_abc123');
  assert.equal(url, 'https://hackarena.example.com/verify/v_abc123');

  const liUrl = buildLinkedInAddCertUrl({
    title: 'First Place Winner',
    organizationName: 'HackArena',
    issueDate: '2027-04-15',
    certificateNumber: 'HA-2027-TEST1234',
    verificationUrl: url,
  });
  assert.ok(liUrl.startsWith('https://www.linkedin.com/profile/add?'));
  assert.ok(liUrl.includes('certId=HA-2027-TEST1234'));
});

test('renders crisp Design #03 SVG without SAMPLE watermark and escapes XSS payloads', () => {
  const svg = renderCertificateSvg({
    certificateNumber: 'HA-2027-ABCD1234',
    recipientFullName: 'Alisher <script>alert(1)</script> Karimov',
    type: 'FIRST_PLACE',
    hackathonTitle: 'Global AI Challenge 2027',
    organizerName: 'HackArena',
    startDate: '2027-03-14',
    endDate: '2027-03-16',
    issueDate: '2027-03-20',
    authorizedSignatoryName: 'Azizbek Rakhimov',
    authorizedSignatoryTitle: 'Program Director',
    verificationUrl: 'https://hackarena.uz/verify/v_testtoken',
  });
  assert.ok(svg.includes('#FFFFFF'));
  assert.ok(svg.includes('#155EEF'));
  assert.ok(svg.includes('FIRST PLACE'));
  assert.ok(svg.includes('HA-2027-ABCD1234'));
  assert.ok(!svg.toUpperCase().includes('SAMPLE'));
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('&lt;script&gt;'));
});

test('generates real A4 Landscape vector PDF bytes with %PDF- header', async () => {
  const bytes = await generateCertificatePdfBytes({
    certificateNumber: 'HA-2027-PDFCHECK',
    recipientFullName: 'Madina Yusupova',
    type: 'COMPLETION',
    hackathonTitle: 'FinTech UZ Hackathon',
    organizerName: 'HackArena',
    projectName: 'PayFlow AI',
    city: 'Tashkent',
    country: 'Uzbekistan',
    startDate: '2027-05-01',
    endDate: '2027-05-03',
    verifiedDuration: '48 hours',
    issueDate: '2027-05-05',
    authorizedSignatoryName: 'Timur Bekmurodov',
    authorizedSignatoryTitle: 'Lead Organizer',
    verificationUrl: 'https://hackarena.uz/verify/v_pdfcheck',
    status: 'VERIFIED',
  });
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.byteLength > 2000);
  const header = Buffer.from(bytes.slice(0, 5)).toString('ascii');
  assert.equal(header, '%PDF-');
});

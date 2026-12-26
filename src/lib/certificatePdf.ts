import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib';
import QRCode from 'qrcode';
import fs from 'node:fs';
import {
  CERTIFICATE_TYPE_MAP,
  formatCertDateEn,
  formatCertDateRangeEn,
  type CertificateRenderData,
} from './certificates.ts';

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

// Convert unsupported characters safely if using standard WinAnsi PDF fonts
function toSafePdfText(text: string, hasUnicodeFont: boolean): string {
  if (hasUnicodeFont) return text;
  return text
    .replace(/[‘’ʻ`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/•/g, '|')
    .replace(/[^\x20-\xFF]/g, '');
}

function wrapByWidth(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function tryEmbedImage(pdfDoc: PDFDocument, src: string | undefined) {
  if (!src) return null;
  try {
    let bytes: Uint8Array;
    let isPng = false;
    if (src.startsWith('data:image/png;base64,')) {
      bytes = Buffer.from(src.slice('data:image/png;base64,'.length), 'base64');
      isPng = true;
    } else if (src.startsWith('data:image/jpeg;base64,') || src.startsWith('data:image/jpg;base64,')) {
      const idx = src.indexOf('base64,');
      bytes = Buffer.from(src.slice(idx + 7), 'base64');
      isPng = false;
    } else if (/^https:\/\//i.test(src)) {
      const res = await fetch(src, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) return null;
      const cType = res.headers.get('content-type') || '';
      isPng = cType.includes('png') || src.toLowerCase().endsWith('.png');
      bytes = new Uint8Array(await res.arrayBuffer());
    } else {
      return null;
    }
    return isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
  } catch {
    return null;
  }
}

/**
 * Generates an A4 Landscape (297 x 210 mm = 841.89 x 595.28 pt) vector PDF
 * strictly styled as Design #03: Modern International.
 * Zero dark/neon background, zero SAMPLE watermark, real scannable QR code.
 */
export async function generateCertificatePdfBytes(data: CertificateRenderData): Promise<Uint8Array> {
  const W = 841.89; // 297 mm
  const H = 595.28; // 210 mm
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${CERTIFICATE_TYPE_MAP[data.type]?.labelEn || 'Certificate'} - ${data.recipientFullName}`);
  pdfDoc.setAuthor('HackArena');
  pdfDoc.setSubject(`Certificate ID: ${data.certificateNumber}`);
  pdfDoc.setCreator('HackArena Certificate Engine');

  // Optional Unicode TTF embedding via CERT_FONT_PATH env var
  let fontRegular: PDFFont;
  let fontBold: PDFFont;
  let hasUnicode = false;
  const customFontPath = process.env.CERT_FONT_PATH;
  if (customFontPath && fs.existsSync(customFontPath)) {
    try {
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      pdfDoc.registerFontkit(fontkit);
      const fontBytes = fs.readFileSync(customFontPath);
      fontRegular = await pdfDoc.embedFont(fontBytes);
      fontBold = fontRegular;
      hasUnicode = true;
    } catch {
      fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    }
  } else {
    fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  }
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const page = pdfDoc.addPage([W, H]);

  const white = hexToRgb('#FFFFFF');
  const navy = hexToRgb('#0A1733');
  const royal = hexToRgb('#155EEF');
  const sky = hexToRgb('#38BDF8');
  const ice = hexToRgb('#BAE6FD');
  const muted = hexToRgb('#475569');
  const borderGray = hexToRgb('#E2E8F0');
  const subtleGray = hexToRgb('#64748B');

  // Crisp white background
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: white });

  // Outer architectural frame
  page.drawRectangle({
    x: 18,
    y: 18,
    width: W - 36,
    height: H - 36,
    borderColor: borderGray,
    borderWidth: 1,
  });

  // Right-side geometric vector panels (Design #03: Modern International)
  // pdf-lib origin is bottom-left!
  const drawPoly = (pts: [number, number][], color: ReturnType<typeof rgb>, opacity = 1) => {
    const pathStr = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ') + ' Z';
    page.drawSvgPath(pathStr, { x: 0, y: H, color, opacity });
  };

  drawPoly(
    [
      [625, 0],
      [W, 0],
      [W, 370],
      [680, 185],
    ],
    royal,
    0.95,
  );
  drawPoly(
    [
      [705, 0],
      [W, 0],
      [W, 255],
    ],
    sky,
    0.45,
  );
  drawPoly(
    [
      [590, 135],
      [748, 280],
      [652, 398],
    ],
    sky,
    0.16,
  );
  drawPoly(
    [
      [730, 255],
      [W, 170],
      [W, 490],
    ],
    ice,
    0.5,
  );
  drawPoly(
    [
      [640, H],
      [W, 455],
      [W, H],
    ],
    ice,
    0.38,
  );

  // Bottom-left sky-blue geometric accents
  drawPoly(
    [
      [0, 480],
      [130, H],
      [0, H],
    ],
    ice,
    0.55,
  );
  drawPoly(
    [
      [0, 528],
      [84, H],
      [0, H],
    ],
    sky,
    0.45,
  );

  // Top-left blue bar + // HackArena brand
  page.drawRectangle({ x: 54, y: H - 34, width: 32, height: 3.5, color: royal });
  page.drawSvgPath('M 0 14 L 6 0 L 9.5 0 L 3.5 14 Z', { x: 54, y: H - 46, color: sky });
  page.drawSvgPath('M 7 14 L 13 0 L 16.5 0 L 10.5 14 Z', { x: 54, y: H - 46, color: royal });
  page.drawText('HackArena', {
    x: 76,
    y: H - 59,
    size: 16,
    font: fontBold,
    color: navy,
  });

  // Divider + Organizer logo/name
  page.drawLine({
    start: { x: 168, y: H - 40 },
    end: { x: 168, y: H - 64 },
    thickness: 1,
    color: borderGray,
  });
  const orgImg = await tryEmbedImage(pdfDoc, data.organizationLogoUrl);
  if (orgImg) {
    const scale = Math.min(95 / orgImg.width, 26 / orgImg.height);
    page.drawImage(orgImg, {
      x: 180,
      y: H - 64,
      width: orgImg.width * scale,
      height: orgImg.height * scale,
    });
  } else {
    page.drawText(toSafePdfText(data.organizerName, hasUnicode), {
      x: 180,
      y: H - 57,
      size: 10.5,
      font: fontBold,
      color: muted,
    });
  }

  // Optional status badge if REVOKED or REPLACED
  if (data.status === 'REVOKED' || data.status === 'REPLACED') {
    const badgeText = data.status;
    page.drawRectangle({
      x: W - 180,
      y: H - 56,
      width: 126,
      height: 24,
      color: data.status === 'REVOKED' ? hexToRgb('#FEE2E2') : hexToRgb('#FEF3C7'),
      borderColor: data.status === 'REVOKED' ? hexToRgb('#DC2626') : hexToRgb('#D97706'),
      borderWidth: 1,
    });
    page.drawText(badgeText, {
      x: W - 145,
      y: H - 48,
      size: 10,
      font: fontBold,
      color: data.status === 'REVOKED' ? hexToRgb('#B91C1C') : hexToRgb('#B45309'),
    });
  }

  // Heading
  const meta = CERTIFICATE_TYPE_MAP[data.type] || CERTIFICATE_TYPE_MAP.PARTICIPATION;
  page.drawText(meta.headingLine1, { x: 54, y: H - 128, size: 32, font: fontBold, color: navy });
  page.drawText(meta.headingLine2, { x: 54, y: H - 162, size: 32, font: fontBold, color: royal });
  page.drawLine({
    start: { x: 54, y: H - 178 },
    end: { x: 170, y: H - 178 },
    thickness: 2.2,
    color: sky,
  });

  // Statement & recipient name
  page.drawText('This certifies that', { x: 54, y: H - 214, size: 12, font: fontRegular, color: muted });
  const safeName = toSafePdfText(data.recipientFullName, hasUnicode);
  let nameSize = 34;
  while (nameSize > 18 && fontBold.widthOfTextAtSize(safeName, nameSize) > 510) {
    nameSize -= 2;
  }
  page.drawText(safeName, { x: 54, y: H - 258, size: nameSize, font: fontBold, color: royal });
  page.drawLine({
    start: { x: 54, y: H - 274 },
    end: { x: 556, y: H - 274 },
    thickness: 1.2,
    color: ice,
  });

  // Lead text & Hackathon title
  page.drawText(meta.leadText, { x: 54, y: H - 302, size: 11.5, font: fontRegular, color: muted });
  const safeEvent = toSafePdfText(data.hackathonTitle, hasUnicode);
  const eventLines = wrapByWidth(safeEvent, fontBold, 18, 500).slice(0, 2);
  let cursorY = H - 328;
  for (const line of eventLines) {
    page.drawText(line, { x: 54, y: cursorY, size: 18, font: fontBold, color: navy });
    cursorY -= 22;
  }
  page.drawText(`organized by ${toSafePdfText(data.organizerName, hasUnicode)}`, {
    x: 54,
    y: cursorY - 2,
    size: 11,
    font: fontBold,
    color: muted,
  });

  // Optional confirmed metadata lines
  let metaY = cursorY - 28;
  const info1 = [
    data.projectName ? `Project: ${toSafePdfText(data.projectName, hasUnicode)}` : '',
    data.recipientRole ? `Role: ${toSafePdfText(data.recipientRole, hasUnicode)}` : '',
  ]
    .filter(Boolean)
    .join('   |   ');
  if (info1) {
    page.drawText(info1, { x: 54, y: metaY, size: 10.5, font: fontBold, color: navy });
    metaY -= 18;
  }

  const loc = [data.city, data.country].filter(Boolean).join(', ');
  const dateRange = formatCertDateRangeEn(data.startDate, data.endDate);
  const info2 = [toSafePdfText(loc, hasUnicode), toSafePdfText(dateRange, hasUnicode)]
    .filter(Boolean)
    .join('   |   ');
  if (info2) {
    page.drawText(info2, { x: 54, y: metaY, size: 9.5, font: fontRegular, color: muted });
    metaY -= 16;
  }

  const info3 = [
    data.verifiedDuration ? `Duration: ${toSafePdfText(data.verifiedDuration, hasUnicode)}` : '',
    data.issueDate ? `Issued on: ${toSafePdfText(formatCertDateEn(data.issueDate), hasUnicode)}` : '',
  ]
    .filter(Boolean)
    .join('   |   ');
  if (info3) {
    page.drawText(info3, { x: 54, y: metaY, size: 9.5, font: fontRegular, color: muted });
  }

  // Footer divider
  page.drawLine({
    start: { x: 54, y: 152 },
    end: { x: 658, y: 152 },
    thickness: 0.8,
    color: borderGray,
  });

  // Signature area
  const sigImg = await tryEmbedImage(pdfDoc, data.signatureImageUrl);
  if (sigImg) {
    const scale = Math.min(130 / sigImg.width, 34 / sigImg.height);
    page.drawImage(sigImg, {
      x: 54,
      y: 104,
      width: sigImg.width * scale,
      height: sigImg.height * scale,
    });
  }
  page.drawLine({ start: { x: 54, y: 98 }, end: { x: 228, y: 98 }, thickness: 1, color: navy });
  page.drawText(toSafePdfText(data.authorizedSignatoryName, hasUnicode), {
    x: 54,
    y: 82,
    size: 10.5,
    font: fontBold,
    color: navy,
  });
  page.drawText(toSafePdfText(data.authorizedSignatoryTitle || 'Event Organizer', hasUnicode), {
    x: 54,
    y: 68,
    size: 9,
    font: fontRegular,
    color: muted,
  });

  // Certificate ID & verification URL
  page.drawText('CERTIFICATE ID', { x: 270, y: 106, size: 8, font: fontBold, color: subtleGray });
  page.drawText(data.certificateNumber, { x: 270, y: 88, size: 12, font: fontMono, color: navy });
  page.drawText('Verify authenticity:', { x: 270, y: 72, size: 8.5, font: fontRegular, color: subtleGray });
  const shortVerify =
    data.verificationUrl.length > 52 ? `${data.verificationUrl.slice(0, 52)}...` : data.verificationUrl;
  page.drawText(shortVerify, { x: 270, y: 58, size: 8, font: fontBold, color: royal });

  // Real embedded QR code PNG
  const qrBuffer = await QRCode.toBuffer(data.verificationUrl, {
    type: 'png',
    width: 320,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#0A1733', light: '#FFFFFF' },
  });
  const qrImage = await pdfDoc.embedPng(qrBuffer);
  page.drawRectangle({
    x: 690,
    y: 62,
    width: 96,
    height: 96,
    color: white,
    borderColor: ice,
    borderWidth: 1.5,
  });
  page.drawImage(qrImage, { x: 696, y: 68, width: 84, height: 84 });
  page.drawText('SCAN TO VERIFY', { x: 700, y: 47, size: 7.5, font: fontBold, color: navy });

  return await pdfDoc.save();
}

import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { renderCertificateSvg, type CertificateRenderData } from '../lib/certificates.ts';

const PNG_WIDTH = 3508; // Exact A4 Landscape 300 DPI
const PNG_HEIGHT = 2480;

export async function generateQrDataUrl(verificationUrl: string): Promise<string> {
  try {
    return await QRCode.toDataURL(verificationUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0A1733', light: '#FFFFFF' },
    });
  } catch {
    return '';
  }
}

export async function exportCertificatePng(
  data: CertificateRenderData,
  filename: string,
): Promise<boolean> {
  const qrDataUrl = data.qrDataUrl || (await generateQrDataUrl(data.verificationUrl));
  const svgString = renderCertificateSvg({ ...data, qrDataUrl });
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('SVG_RENDER_FAILED'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = PNG_WIDTH;
    canvas.height = PNG_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PNG_WIDTH, PNG_HEIGHT);
    ctx.drawImage(img, 0, 0, PNG_WIDTH, PNG_HEIGHT);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 1.0),
    );
    if (!blob) return false;

    const dlUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = dlUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
    return true;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface CertificateDocumentProps {
  data: CertificateRenderData;
  className?: string;
}

/**
 * Crisp A4 Landscape preview (Design #03: Modern International).
 * Uses white #FFFFFF + #0A1733 + #155EEF + #38BDF8 + #BAE6FD strictly inside the document.
 * Rendered via SVG data URI so untrusted text can never inject active DOM nodes.
 */
export function CertificateDocument({ data, className = '' }: CertificateDocumentProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>(data.qrDataUrl || '');

  useEffect(() => {
    let active = true;
    if (data.qrDataUrl) {
      setQrDataUrl(data.qrDataUrl);
      return;
    }
    if (!data.verificationUrl) return;
    void generateQrDataUrl(data.verificationUrl).then((url) => {
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [data.verificationUrl, data.qrDataUrl]);

  const svgDataUri = useMemo(() => {
    const svg = renderCertificateSvg({ ...data, qrDataUrl });
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [data, qrDataUrl]);

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border border-[#BAE6FD]/60 bg-white shadow-[0_16px_50px_rgba(10,23,51,0.45)] ${className}`}
      style={{ aspectRatio: '1188 / 840' }}
    >
      <img
        src={svgDataUri}
        alt={`Certificate ${data.certificateNumber} — ${data.recipientFullName}`}
        className="w-full h-full object-contain block bg-white select-none"
        draggable={false}
      />
    </div>
  );
}

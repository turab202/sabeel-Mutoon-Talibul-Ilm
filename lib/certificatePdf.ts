'use client';

import '@fontsource/noto-naskh-arabic/400.css';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { ApiIssuedCertificateRow, ApiCertificateDesign } from '@/types/api';

type ExtendedDesign = ApiCertificateDesign & {
  bodyText?: string;
  bodyTextAr?: string;
  fontFamily?: string;
  borderWidth?: number;
  patternStyle?: string;
  headerStyle?: string;
  showWatermark?: boolean;
  watermarkText?: string;
  accentBand?: boolean;
};

export async function downloadCertificatePdf(cert: ApiIssuedCertificateRow): Promise<void> {
  const design = (cert.templateDesign ?? {}) as ExtendedDesign;
  const landscape = (cert.templateOrientation ?? 'landscape') === 'landscape';
  const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(cert.certificateNumber)}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 160, margin: 1, errorCorrectionLevel: 'M' });

  const w = landscape ? 1122 : 794;
  const h = landscape ? 794 : 1122;

  const container = document.createElement('div');
  container.style.cssText = `position:fixed;left:-10000px;top:0;width:${w}px;height:${h}px;`;
  container.innerHTML = buildCertificateHtml(cert, design, landscape, qrDataUrl, verifyUrl);
  document.body.appendChild(container);

  try {
    await document.fonts.ready;
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: design.backgroundColor ?? '#FDFBF5',
    });
    const pdf = new jsPDF({
      orientation: landscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', 0, 0, pw, ph, undefined, 'FAST');
    pdf.save(`certificate-${cert.certificateNumber}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

function buildCertificateHtml(
  cert: ApiIssuedCertificateRow,
  design: ExtendedDesign,
  landscape: boolean,
  qrDataUrl: string,
  verifyUrl: string,
): string {
  const borderStyle = design.borderStyle ?? 'classic';
  if (design.accentBand) return modernMinimalHtml(cert, design, landscape, qrDataUrl, verifyUrl);
  if (borderStyle === 'ornate' && design.patternStyle === 'geometric') return islamicHtml(cert, design, landscape, qrDataUrl, verifyUrl);
  if (borderStyle === 'ornate' && design.patternStyle === 'floral') return premiumHtml(cert, design, landscape, qrDataUrl, verifyUrl);
  if (borderStyle === 'minimal' && !design.accentBand) return blankHtml(cert, design, landscape, qrDataUrl, verifyUrl);
  return classicHtml(cert, design, landscape, qrDataUrl, verifyUrl);
}

// ── Shared helpers ────────────────────────────────────────────────────────────

function e(v: string | undefined | null): string {
  return (v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function fmtDate(d: string): string {
  const dt = new Date(`${d}T00:00:00`);
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

function signatoryRow(design: ExtendedDesign, primary: string): string {
  const sigs = design.signatories ?? [];
  if (!sigs.length) return '';
  const items = sigs.map((s) => `
    <div style="text-align:center;min-width:140px;">
      ${s.signatureUrl ? `<img src="${e(s.signatureUrl)}" alt="" style="height:44px;max-width:120px;object-fit:contain;display:block;margin:0 auto 4px;"/>` : '<div style="height:44px;"></div>'}
      <div style="border-top:1px solid ${primary};padding-top:4px;font-size:13px;font-weight:700;">${e(s.name)}</div>
      <div style="font-size:11px;color:#737B75;">${e(s.title)}</div>
    </div>`).join('');
  return `<div style="display:flex;gap:40px;justify-content:center;flex-wrap:wrap;">${items}</div>`;
}

function footerBar(cert: ApiIssuedCertificateRow, design: ExtendedDesign, qrDataUrl: string, verifyUrl: string, left: string, bottom: string): string {
  return `<div style="position:absolute;left:${left};right:${left};bottom:${bottom};display:flex;align-items:flex-end;justify-content:space-between;">
    <div style="font-size:12px;color:#525D56;text-align:left;">
      <div><strong>Issue date:</strong> ${e(fmtDate(cert.issueDate))}</div>
      <div><strong>Certificate ID:</strong> ${e(cert.certificateNumber)}</div>
      <div style="margin-top:3px;font-size:10px;">${e(verifyUrl)}</div>
    </div>
    ${design.stampUrl ? `<img src="${e(design.stampUrl)}" alt="" style="height:80px;width:80px;object-fit:contain;"/>` : ''}
    ${design.showQrCode !== false ? `<img src="${qrDataUrl}" alt="QR" style="width:80px;height:80px;"/>` : ''}
  </div>`;
}

// ── 1. Classic Academic ───────────────────────────────────────────────────────

function classicHtml(cert: ApiIssuedCertificateRow, design: ExtendedDesign, landscape: boolean, qrDataUrl: string, verifyUrl: string): string {
  const bg = design.backgroundColor ?? '#FDFBF5';
  const primary = design.primaryColor ?? '#173D35';
  const accent = design.accentColor ?? '#C6A66B';
  const bw = design.borderWidth ?? 3;
  const pad = landscape ? 48 : 60;
  const innerPad = landscape ? 34 : 44;
  const mt1 = landscape ? 36 : 72;
  const nameSz = landscape ? 38 : 44;
  const mt2 = landscape ? 16 : 28;

  return `<div style="width:100%;height:100%;box-sizing:border-box;background:${bg};padding:${pad}px;font-family:'Noto Naskh Arabic',serif;">
    <div style="height:100%;border:${bw}px double ${primary};box-sizing:border-box;padding:${innerPad}px 48px;position:relative;text-align:center;">
      <div style="position:absolute;top:${innerPad}px;left:${innerPad + 6}px;right:${innerPad + 6}px;height:1px;background:${accent};opacity:0.5;"></div>
      <div style="position:absolute;bottom:${innerPad}px;left:${innerPad + 6}px;right:${innerPad + 6}px;height:1px;background:${accent};opacity:0.5;"></div>
      ${design.logoUrl ? `<img src="${e(design.logoUrl)}" alt="" style="position:absolute;top:${innerPad + 8}px;left:${innerPad + 8}px;height:54px;max-width:120px;object-fit:contain;"/>` : ''}
      <div style="color:${primary};font-size:18px;font-weight:700;letter-spacing:5px;margin-top:8px;">SABEELUN NAJAAH</div>
      <div style="width:140px;height:1px;background:${accent};margin:10px auto;"></div>
      <div dir="rtl" style="color:${accent};font-size:${landscape ? 44 : 52}px;margin-top:${mt1}px;">${e(cert.templateTitleAr ?? 'شهادة إتمام')}</div>
      <div style="color:${primary};font-size:${landscape ? 30 : 36}px;font-weight:700;margin-top:6px;">${e(cert.templateTitleEn ?? 'Certificate of Completion')}</div>
      <div style="width:160px;height:2px;background:${accent};margin:20px auto;"></div>
      <div style="font-size:16px;color:#737B75;">This is to certify that</div>
      <div dir="auto" style="color:${primary};font-size:${nameSz}px;font-weight:700;margin-top:14px;">${e(cert.studentNameSnapshot)}</div>
      <div style="font-size:16px;margin-top:${mt2}px;color:#525D56;">${e(design.bodyText ?? 'has successfully completed all requirements of')}</div>
      <div style="color:${accent};font-size:24px;font-weight:700;margin-top:8px;">${e(cert.programNameSnapshot)}</div>
      <div style="font-size:15px;margin-top:6px;color:#737B75;">${e(cert.batchNameSnapshot)}</div>
      ${cert.completedMutoonSnapshot?.length ? `<div style="font-size:13px;color:#737B75;margin-top:10px;">Completed: ${e(cert.completedMutoonSnapshot.join(' · '))}</div>` : ''}
      <div style="margin-top:${landscape ? 24 : 36}px;">${signatoryRow(design, primary)}</div>
      ${footerBar(cert, design, qrDataUrl, verifyUrl, '48px', '${innerPad}px')}
    </div>
  </div>`;
}

// ── 2. Islamic Learning ───────────────────────────────────────────────────────

function islamicHtml(cert: ApiIssuedCertificateRow, design: ExtendedDesign, landscape: boolean, qrDataUrl: string, verifyUrl: string): string {
  const bg = design.backgroundColor ?? '#FEFCF5';
  const primary = design.primaryColor ?? '#1A3D2E';
  const accent = design.accentColor ?? '#B8963E';
  const nameSz = landscape ? 38 : 44;
  const mt1 = landscape ? 28 : 56;

  const cornerSvg = (flip: boolean) => {
    const sx = flip ? '-1,1' : '1,1';
    return `<svg width="60" height="60" viewBox="0 0 60 60" style="position:absolute;${flip ? 'right:0;' : 'left:0;'}top:0;opacity:0.55;">
      <g transform="scale(${sx}) translate(${flip ? '-60' : '0'},0)">
        <polygon points="0,0 40,0 0,40" fill="${accent}" opacity="0.3"/>
        <line x1="0" y1="0" x2="50" y2="0" stroke="${accent}" stroke-width="1.5"/>
        <line x1="0" y1="0" x2="0" y2="50" stroke="${accent}" stroke-width="1.5"/>
        <rect x="8" y="8" width="6" height="6" transform="rotate(45 11 11)" fill="${accent}" opacity="0.6"/>
        <rect x="20" y="8" width="5" height="5" transform="rotate(45 22.5 10.5)" fill="${accent}" opacity="0.4"/>
        <rect x="8" y="20" width="5" height="5" transform="rotate(45 10.5 22.5)" fill="${accent}" opacity="0.4"/>
      </g>
    </svg>`;
  };

  const bottomCornerSvg = (flip: boolean) => {
    const sx = flip ? '-1,-1' : '1,-1';
    return `<svg width="60" height="60" viewBox="0 0 60 60" style="position:absolute;${flip ? 'right:0;' : 'left:0;'}bottom:0;opacity:0.55;">
      <g transform="scale(${sx}) translate(${flip ? '-60' : '0'},-60)">
        <polygon points="0,0 40,0 0,40" fill="${accent}" opacity="0.3"/>
        <line x1="0" y1="0" x2="50" y2="0" stroke="${accent}" stroke-width="1.5"/>
        <line x1="0" y1="0" x2="0" y2="50" stroke="${accent}" stroke-width="1.5"/>
        <rect x="8" y="8" width="6" height="6" transform="rotate(45 11 11)" fill="${accent}" opacity="0.6"/>
      </g>
    </svg>`;
  };

  return `<div style="width:100%;height:100%;box-sizing:border-box;background:${bg};padding:${landscape ? 40 : 52}px;font-family:'Noto Naskh Arabic',serif;">
    <div style="height:100%;border:3px solid ${accent};box-sizing:border-box;padding:${landscape ? 30 : 40}px 44px;position:relative;text-align:center;">
      <div style="position:absolute;inset:6px;border:1px solid ${primary};pointer-events:none;"></div>
      ${cornerSvg(false)}${cornerSvg(true)}${bottomCornerSvg(false)}${bottomCornerSvg(true)}
      ${design.showWatermark ? `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0.04;font-size:${landscape ? 80 : 60}px;color:${primary};font-family:'Noto Naskh Arabic',serif;">${e(design.watermarkText ?? 'بسم الله الرحمن الرحيم')}</div>` : ''}
      ${design.logoUrl ? `<img src="${e(design.logoUrl)}" alt="" style="position:absolute;top:36px;left:52px;height:54px;max-width:120px;object-fit:contain;"/>` : ''}
      <div dir="rtl" style="color:${accent};font-size:${landscape ? 20 : 24}px;margin-top:4px;">بسم الله الرحمن الرحيم</div>
      <div style="color:${primary};font-size:16px;font-weight:700;letter-spacing:4px;margin-top:8px;">SABEELUN NAJAAH</div>
      <div style="width:120px;height:1px;background:${accent};margin:10px auto;"></div>
      <div dir="rtl" style="color:${accent};font-size:${landscape ? 42 : 50}px;margin-top:${mt1}px;">${e(cert.templateTitleAr ?? 'شهادة الدراسات الإسلامية')}</div>
      <div style="color:${primary};font-size:${landscape ? 28 : 34}px;font-weight:700;margin-top:6px;">${e(cert.templateTitleEn ?? 'Certificate of Islamic Studies')}</div>
      <div style="width:160px;height:2px;background:${accent};margin:18px auto;"></div>
      <div style="font-size:16px;color:#737B75;">This is to certify that</div>
      <div dir="auto" style="color:${primary};font-size:${nameSz}px;font-weight:700;margin-top:12px;">${e(cert.studentNameSnapshot)}</div>
      <div style="font-size:16px;margin-top:${landscape ? 14 : 24}px;color:#525D56;">${e(design.bodyText ?? 'has successfully completed the sacred study of')}</div>
      <div style="color:${accent};font-size:22px;font-weight:700;margin-top:8px;">${e(cert.programNameSnapshot)}</div>
      <div style="font-size:14px;margin-top:6px;color:#737B75;">${e(cert.batchNameSnapshot)}</div>
      ${cert.completedMutoonSnapshot?.length ? `<div style="font-size:13px;color:#737B75;margin-top:10px;">Completed: ${e(cert.completedMutoonSnapshot.join(' · '))}</div>` : ''}
      <div style="margin-top:${landscape ? 20 : 32}px;">${signatoryRow(design, primary)}</div>
      ${footerBar(cert, design, qrDataUrl, verifyUrl, '44px', '30px')}
    </div>
  </div>`;
}

// ── 3. Modern Minimal ─────────────────────────────────────────────────────────

function modernMinimalHtml(cert: ApiIssuedCertificateRow, design: ExtendedDesign, landscape: boolean, qrDataUrl: string, verifyUrl: string): string {
  const bg = design.backgroundColor ?? '#FFFFFF';
  const primary = design.primaryColor ?? '#111827';
  const accent = design.accentColor ?? '#173D35';
  const nameSz = landscape ? 40 : 48;

  return `<div style="width:100%;height:100%;box-sizing:border-box;background:${bg};display:flex;font-family:system-ui,sans-serif;">
    <div style="width:12px;background:${accent};flex-shrink:0;"></div>
    <div style="flex:1;padding:${landscape ? 52 : 64}px 56px;position:relative;display:flex;flex-direction:column;">
      <div style="position:absolute;top:0;left:12px;right:0;height:4px;background:${design.accentColor ?? '#C6A66B'};"></div>
      ${design.logoUrl ? `<img src="${e(design.logoUrl)}" alt="" style="position:absolute;top:20px;right:56px;height:48px;max-width:110px;object-fit:contain;"/>` : ''}
      <div style="color:#6B7280;font-size:13px;letter-spacing:4px;font-weight:600;">SABEELUN NAJAAH</div>
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;margin-top:${landscape ? 0 : 20}px;">
        <div dir="rtl" style="color:${accent};font-size:${landscape ? 36 : 44}px;margin-bottom:6px;">${e(cert.templateTitleAr ?? 'شهادة تقدير')}</div>
        <div style="color:${primary};font-size:${landscape ? 34 : 40}px;font-weight:800;line-height:1.1;">${e(cert.templateTitleEn ?? 'Certificate of Achievement')}</div>
        <div style="width:60px;height:3px;background:${accent};margin:20px 0;"></div>
        <div style="font-size:15px;color:#6B7280;">This is to certify that</div>
        <div dir="auto" style="color:${primary};font-size:${nameSz}px;font-weight:700;margin-top:10px;line-height:1.2;">${e(cert.studentNameSnapshot)}</div>
        <div style="font-size:16px;margin-top:14px;color:#4B5563;">${e(design.bodyText ?? 'has demonstrated outstanding achievement in')}</div>
        <div style="color:${accent};font-size:22px;font-weight:700;margin-top:6px;">${e(cert.programNameSnapshot)}</div>
        <div style="font-size:14px;margin-top:4px;color:#9CA3AF;">${e(cert.batchNameSnapshot)}</div>
        ${cert.completedMutoonSnapshot?.length ? `<div style="font-size:13px;color:#9CA3AF;margin-top:8px;">Completed: ${e(cert.completedMutoonSnapshot.join(' · '))}</div>` : ''}
      </div>
      <div style="display:flex;align-items:flex-end;justify-content:space-between;margin-top:24px;">
        ${signatoryRow(design, primary)}
        <div style="text-align:right;font-size:11px;color:#9CA3AF;">
          <div>${e(fmtDate(cert.issueDate))}</div>
          <div>${e(cert.certificateNumber)}</div>
          ${design.showQrCode !== false ? `<img src="${qrDataUrl}" alt="QR" style="width:72px;height:72px;margin-top:6px;"/>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

// ── 4. Premium Achievement ────────────────────────────────────────────────────

function premiumHtml(cert: ApiIssuedCertificateRow, design: ExtendedDesign, landscape: boolean, qrDataUrl: string, verifyUrl: string): string {
  const bg = design.backgroundColor ?? '#FDFAF0';
  const primary = design.primaryColor ?? '#1C2B1A';
  const accent = design.accentColor ?? '#C6A66B';
  const bw = design.borderWidth ?? 5;
  const nameSz = landscape ? 36 : 44;
  const mt1 = landscape ? 28 : 52;

  const floralRow = `<div style="display:flex;justify-content:center;gap:10px;margin:8px 0;">
    ${[0,1,2,3,4].map((i) => `<div style="width:${i%2===0?10:7}px;height:${i%2===0?10:7}px;border-radius:50%;background:${accent};opacity:0.4;margin-top:${i%2===0?0:3}px;"></div>`).join('')}
  </div>`;

  return `<div style="width:100%;height:100%;box-sizing:border-box;background:${bg};padding:${landscape ? 44 : 56}px;font-family:'Noto Naskh Arabic',serif;">
    <div style="height:100%;border:${bw}px solid ${accent};box-sizing:border-box;padding:${landscape ? 28 : 36}px 44px;position:relative;text-align:center;">
      <div style="position:absolute;inset:8px;border:1px solid ${primary};pointer-events:none;"></div>
      <div style="position:absolute;inset:11px;border:0.5px solid ${accent};opacity:0.4;pointer-events:none;"></div>
      ${design.showWatermark ? `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0.03;font-size:${landscape ? 100 : 80}px;color:${primary};font-weight:900;">${e(design.watermarkText ?? 'Sabeelun Najaah')}</div>` : ''}
      ${design.logoUrl ? `<img src="${e(design.logoUrl)}" alt="" style="position:absolute;top:36px;left:52px;height:54px;max-width:120px;object-fit:contain;"/>` : ''}
      ${design.stampUrl ? `<img src="${e(design.stampUrl)}" alt="" style="position:absolute;right:52px;bottom:80px;height:90px;width:90px;object-fit:contain;"/>` : ''}
      ${floralRow}
      <div style="color:${primary};font-size:16px;font-weight:700;letter-spacing:5px;margin-top:4px;">SABEELUN NAJAAH</div>
      <div style="width:140px;height:1.5px;background:${accent};margin:10px auto;"></div>
      <div dir="rtl" style="color:${accent};font-size:${landscape ? 44 : 54}px;margin-top:${mt1}px;">${e(cert.templateTitleAr ?? 'شهادة التميّز')}</div>
      <div style="color:${primary};font-size:${landscape ? 30 : 36}px;font-weight:700;margin-top:6px;">${e(cert.templateTitleEn ?? 'Certificate of Excellence')}</div>
      <div style="width:160px;height:2px;background:${accent};margin:18px auto;"></div>
      <div style="font-size:16px;color:#737B75;">This is to certify that</div>
      <div dir="auto" style="color:${primary};font-size:${nameSz}px;font-weight:700;margin-top:12px;">${e(cert.studentNameSnapshot)}</div>
      <div style="font-size:16px;margin-top:${landscape ? 14 : 22}px;color:#525D56;">${e(design.bodyText ?? 'has achieved excellence and successfully completed')}</div>
      <div style="color:${accent};font-size:22px;font-weight:700;margin-top:8px;">${e(cert.programNameSnapshot)}</div>
      <div style="font-size:14px;margin-top:6px;color:#737B75;">${e(cert.batchNameSnapshot)}</div>
      ${cert.completedMutoonSnapshot?.length ? `<div style="font-size:13px;color:#737B75;margin-top:10px;">Completed: ${e(cert.completedMutoonSnapshot.join(' · '))}</div>` : ''}
      <div style="margin-top:${landscape ? 20 : 32}px;">${signatoryRow(design, primary)}</div>
      ${floralRow}
      ${footerBar(cert, design, qrDataUrl, verifyUrl, '44px', '28px')}
    </div>
  </div>`;
}

// ── 5. Custom Blank ───────────────────────────────────────────────────────────

function blankHtml(cert: ApiIssuedCertificateRow, design: ExtendedDesign, landscape: boolean, qrDataUrl: string, verifyUrl: string): string {
  const bg = design.backgroundColor ?? '#FFFFFF';
  const primary = design.primaryColor ?? '#202923';
  const accent = design.accentColor ?? '#C6A66B';
  const nameSz = landscape ? 38 : 46;

  return `<div style="width:100%;height:100%;box-sizing:border-box;background:${bg};padding:${landscape ? 48 : 60}px;font-family:'Noto Naskh Arabic',serif;">
    <div style="height:100%;border:1px solid #D1D5DB;box-sizing:border-box;padding:${landscape ? 36 : 48}px 48px;position:relative;text-align:center;">
      ${design.logoUrl ? `<img src="${e(design.logoUrl)}" alt="" style="position:absolute;top:36px;left:48px;height:54px;max-width:120px;object-fit:contain;"/>` : ''}
      ${design.stampUrl ? `<img src="${e(design.stampUrl)}" alt="" style="position:absolute;right:48px;bottom:72px;height:80px;width:80px;object-fit:contain;"/>` : ''}
      <div style="color:${primary};font-size:16px;font-weight:700;letter-spacing:4px;">SABEELUN NAJAAH</div>
      <div dir="rtl" style="color:${accent};font-size:${landscape ? 40 : 48}px;margin-top:${landscape ? 36 : 72}px;">${e(cert.templateTitleAr ?? 'شهادة')}</div>
      <div style="color:${primary};font-size:${landscape ? 28 : 34}px;font-weight:700;margin-top:6px;">${e(cert.templateTitleEn ?? 'Certificate')}</div>
      <div style="width:120px;height:1px;background:#D1D5DB;margin:18px auto;"></div>
      <div style="font-size:16px;color:#737B75;">This is to certify that</div>
      <div dir="auto" style="color:${primary};font-size:${nameSz}px;font-weight:700;margin-top:12px;">${e(cert.studentNameSnapshot)}</div>
      <div style="font-size:16px;margin-top:${landscape ? 14 : 24}px;color:#525D56;">${e(design.bodyText ?? 'has successfully completed')}</div>
      <div style="color:${accent};font-size:22px;font-weight:700;margin-top:8px;">${e(cert.programNameSnapshot)}</div>
      <div style="font-size:14px;margin-top:6px;color:#737B75;">${e(cert.batchNameSnapshot)}</div>
      ${cert.completedMutoonSnapshot?.length ? `<div style="font-size:13px;color:#737B75;margin-top:10px;">Completed: ${e(cert.completedMutoonSnapshot.join(' · '))}</div>` : ''}
      <div style="margin-top:${landscape ? 24 : 36}px;">${signatoryRow(design, primary)}</div>
      ${footerBar(cert, design, qrDataUrl, verifyUrl, '48px', '36px')}
    </div>
  </div>`;
}

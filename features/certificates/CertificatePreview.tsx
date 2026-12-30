'use client';

import type { ApiCertificateDesign } from '@/types/api';

interface Props {
  titleEn: string;
  titleAr: string;
  programName: string;
  bodyText: string;
  design: ApiCertificateDesign;
  orientation: 'landscape' | 'portrait';
}

export function CertificatePreview({ titleEn, titleAr, programName, bodyText, design, orientation }: Props) {
  const primary = design.primaryColor ?? '#173D35';
  const accent = design.accentColor ?? '#C6A66B';
  const bg = design.backgroundColor ?? '#FDFBF5';
  const isPortrait = orientation === 'portrait';

  // Determine which style to render
  const isModernMinimal = !!design.accentBand;
  const isIslamic = design.borderStyle === 'ornate' && design.patternStyle === 'geometric';
  const isPremium = design.borderStyle === 'ornate' && design.patternStyle === 'floral';

  const containerStyle: React.CSSProperties = {
    background: bg,
    width: '100%',
    aspectRatio: isPortrait ? '0.707' : '1.414',
    position: 'relative',
    overflow: 'hidden',
    fontFamily: design.fontFamily === 'sans' ? 'system-ui,sans-serif' : "'Noto Naskh Arabic',serif",
    display: 'flex',
    flexDirection: 'column',
  };

  if (isModernMinimal) {
    return (
      <div style={containerStyle} className="rounded-lg border border-[#E7E9E3] shadow-sm">
        <div style={{ position: 'absolute', top: 0, left: 0, width: 10, bottom: 0, background: primary }} />
        <div style={{ position: 'absolute', top: 0, left: 10, right: 0, height: 3, background: accent }} />
        <div style={{ paddingLeft: 22, paddingRight: 16, paddingTop: 16, paddingBottom: 16, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: 7, color: '#6B7280', letterSpacing: 3, marginBottom: 8 }}>SABEELUN NAJAAH</div>
          <div style={{ fontSize: 11, color: accent, marginBottom: 2 }} dir="rtl">{titleAr || 'شهادة تقدير'}</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: primary, marginBottom: 8 }}>{titleEn || 'Certificate of Achievement'}</div>
          <div style={{ width: 30, height: 2, background: accent, marginBottom: 8 }} />
          <div style={{ fontSize: 7, color: '#6B7280', marginBottom: 4 }}>This is to certify that</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: primary, marginBottom: 6 }}>Student Full Name</div>
          <div style={{ fontSize: 7, color: '#4B5563', marginBottom: 4 }}>{bodyText}</div>
          <div style={{ fontSize: 9, fontWeight: 700, color: accent }}>{programName}</div>
        </div>
      </div>
    );
  }

  if (isIslamic) {
    return (
      <div style={{ ...containerStyle, padding: 8 }} className="rounded-lg shadow-sm">
        <div style={{ flex: 1, border: `2px solid ${accent}`, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '10px 12px', textAlign: 'center' }}>
          <div style={{ position: 'absolute', inset: 3, border: `0.5px solid ${primary}`, pointerEvents: 'none' }} />
          {/* corner triangles */}
          {[
            { top: 0, left: 0 }, { top: 0, right: 0 },
            { bottom: 0, left: 0 }, { bottom: 0, right: 0 },
          ].map((pos, i) => (
            <div key={i} style={{ position: 'absolute', width: 14, height: 14, background: accent, opacity: 0.3, ...pos }} />
          ))}
          <div style={{ fontSize: 8, color: accent, marginBottom: 4 }}>بسم الله الرحمن الرحيم</div>
          <div style={{ fontSize: 7, color: primary, letterSpacing: 2, marginBottom: 6 }}>SABEELUN NAJAAH</div>
          <div style={{ fontSize: 13, color: accent, marginBottom: 2 }} dir="rtl">{titleAr || 'شهادة الدراسات الإسلامية'}</div>
          <div style={{ fontSize: 9, fontWeight: 700, color: primary, marginBottom: 6 }}>{titleEn || 'Certificate of Islamic Studies'}</div>
          <div style={{ width: 40, height: 1, background: accent, marginBottom: 6 }} />
          <div style={{ fontSize: 6, color: '#737B75', marginBottom: 3 }}>This is to certify that</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: primary, marginBottom: 4 }}>Student Full Name</div>
          <div style={{ fontSize: 6, color: '#525D56', marginBottom: 3 }}>{bodyText}</div>
          <div style={{ fontSize: 8, fontWeight: 700, color: accent }}>{programName}</div>
        </div>
      </div>
    );
  }

  if (isPremium) {
    return (
      <div style={{ ...containerStyle, padding: 8 }} className="rounded-lg shadow-sm">
        <div style={{ flex: 1, border: `3px solid ${accent}`, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '10px 12px', textAlign: 'center' }}>
          <div style={{ position: 'absolute', inset: 5, border: `0.5px solid ${primary}`, pointerEvents: 'none' }} />
          <div style={{ display: 'flex', gap: 5, marginBottom: 6 }}>
            {[0,1,2,3,4].map((i) => (
              <div key={i} style={{ width: i%2===0?7:5, height: i%2===0?7:5, borderRadius: '50%', background: accent, opacity: 0.4, marginTop: i%2===0?0:2 }} />
            ))}
          </div>
          <div style={{ fontSize: 7, color: primary, letterSpacing: 2, marginBottom: 4 }}>SABEELUN NAJAAH</div>
          <div style={{ width: 40, height: 1, background: accent, marginBottom: 6 }} />
          <div style={{ fontSize: 13, color: accent, marginBottom: 2 }} dir="rtl">{titleAr || 'شهادة التميّز'}</div>
          <div style={{ fontSize: 9, fontWeight: 700, color: primary, marginBottom: 6 }}>{titleEn || 'Certificate of Excellence'}</div>
          <div style={{ width: 40, height: 1, background: accent, marginBottom: 6 }} />
          <div style={{ fontSize: 6, color: '#737B75', marginBottom: 3 }}>This is to certify that</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: primary, marginBottom: 4 }}>Student Full Name</div>
          <div style={{ fontSize: 6, color: '#525D56', marginBottom: 3 }}>{bodyText}</div>
          <div style={{ fontSize: 8, fontWeight: 700, color: accent, marginBottom: 6 }}>{programName}</div>
          <div style={{ display: 'flex', gap: 5 }}>
            {[0,1,2,3,4].map((i) => (
              <div key={i} style={{ width: i%2===0?7:5, height: i%2===0?7:5, borderRadius: '50%', background: accent, opacity: 0.4, marginTop: i%2===0?0:2 }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Classic (default) and Blank
  const borderStyle = design.borderStyle === 'minimal' ? `1px solid #D1D5DB` : `2px double ${primary}`;
  return (
    <div style={{ ...containerStyle, padding: 8 }} className="rounded-lg shadow-sm">
      <div style={{ flex: 1, border: borderStyle, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '10px 12px', textAlign: 'center' }}>
        {design.borderStyle !== 'minimal' && (
          <div style={{ position: 'absolute', inset: 4, border: `0.5px solid ${accent}`, opacity: 0.5, pointerEvents: 'none' }} />
        )}
        {design.logoUrl && (
          <img src={design.logoUrl} alt="Logo" style={{ position: 'absolute', top: 8, left: 8, height: 24, maxWidth: 60, objectFit: 'contain' }} />
        )}
        <div style={{ fontSize: 7, color: primary, letterSpacing: 3, marginBottom: 4 }}>SABEELUN NAJAAH</div>
        <div style={{ width: 30, height: 1, background: accent, marginBottom: 6 }} />
        <div style={{ fontSize: 13, color: accent, marginBottom: 2 }} dir="rtl">{titleAr || 'شهادة إتمام'}</div>
        <div style={{ fontSize: 9, fontWeight: 700, color: primary, marginBottom: 6 }}>{titleEn || 'Certificate of Completion'}</div>
        <div style={{ width: 40, height: 1.5, background: accent, marginBottom: 6 }} />
        <div style={{ fontSize: 6, color: '#737B75', marginBottom: 3 }}>This is to certify that</div>
        <div style={{ fontSize: 11, fontWeight: 700, color: primary, marginBottom: 4 }}>Student Full Name</div>
        <div style={{ fontSize: 6, color: '#525D56', marginBottom: 3 }}>{bodyText}</div>
        <div style={{ fontSize: 8, fontWeight: 700, color: accent }}>{programName}</div>
      </div>
    </div>
  );
}

import type { ApiCertificateDesign, ApiEligibilityConfig } from '@/types/api';

export interface BuiltinTemplate {
  builtinId: string;
  name: string;
  titleEn: string;
  titleAr: string;
  programName: string;
  orientation: 'landscape' | 'portrait';
  design: ApiCertificateDesign & {
    bodyText: string;
    bodyTextAr: string;
    fontFamily?: string;
    borderWidth?: number;
    patternStyle?: 'none' | 'geometric' | 'floral' | 'lines';
    headerStyle?: 'centered' | 'split' | 'minimal';
    showWatermark?: boolean;
    watermarkText?: string;
    accentBand?: boolean;
  };
  eligibilityConfig: ApiEligibilityConfig;
  /** Inline SVG string for the gallery thumbnail */
  thumbnail: string;
  description: string;
}

const TEAL = '#173D35';
const GOLD = '#C6A66B';
const CREAM = '#FDFBF5';
const GRAY = '#737B75';

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  // ── 1. Classic Academic ──────────────────────────────────────────────────
  {
    builtinId: 'classic-academic',
    name: 'Classic Academic Certificate',
    titleEn: 'Certificate of Completion',
    titleAr: 'شهادة إتمام',
    programName: 'Sabeelun Najaah',
    orientation: 'landscape',
    description: 'Formal, elegant institutional certificate with double-rule border and serif typography.',
    design: {
      backgroundColor: CREAM,
      primaryColor: TEAL,
      accentColor: GOLD,
      borderStyle: 'classic',
      borderWidth: 3,
      bodyText: 'has successfully completed all requirements of',
      bodyTextAr: 'أتمّ بنجاح جميع متطلبات',
      fontFamily: 'serif',
      patternStyle: 'none',
      headerStyle: 'centered',
      showWatermark: false,
      accentBand: false,
      showCertificateId: true,
      showQrCode: true,
      signatories: [
        { name: 'Program Director', title: 'Sabeelun Najaah' },
        { name: 'Academic Supervisor', title: 'Sabeelun Najaah' },
      ],
    },
    eligibilityConfig: { requireExamPass: true, minExamPercentage: 70 },
    thumbnail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
      <rect width="200" height="140" fill="${CREAM}"/>
      <rect x="4" y="4" width="192" height="132" fill="none" stroke="${TEAL}" stroke-width="2"/>
      <rect x="7" y="7" width="186" height="126" fill="none" stroke="${GOLD}" stroke-width="0.8"/>
      <text x="100" y="28" text-anchor="middle" font-size="7" fill="${TEAL}" font-family="serif" letter-spacing="2">SABEELUN NAJAAH</text>
      <line x1="50" y1="33" x2="150" y2="33" stroke="${GOLD}" stroke-width="0.8"/>
      <text x="100" y="52" text-anchor="middle" font-size="11" fill="${GOLD}" font-family="serif">شهادة إتمام</text>
      <text x="100" y="65" text-anchor="middle" font-size="8" fill="${TEAL}" font-family="serif" font-weight="bold">Certificate of Completion</text>
      <text x="100" y="78" text-anchor="middle" font-size="5.5" fill="${GRAY}">This is to certify that</text>
      <text x="100" y="90" text-anchor="middle" font-size="9" fill="${TEAL}" font-family="serif" font-weight="bold">Student Full Name</text>
      <text x="100" y="101" text-anchor="middle" font-size="5" fill="${GRAY}">has successfully completed all requirements of</text>
      <text x="100" y="111" text-anchor="middle" font-size="7" fill="${GOLD}" font-weight="bold">Sabeelun Najaah</text>
      <line x1="30" y1="125" x2="80" y2="125" stroke="${TEAL}" stroke-width="0.6"/>
      <line x1="120" y1="125" x2="170" y2="125" stroke="${TEAL}" stroke-width="0.6"/>
    </svg>`,
  },

  // ── 2. Islamic Learning ──────────────────────────────────────────────────
  {
    builtinId: 'islamic-learning',
    name: 'Islamic Learning Certificate',
    titleEn: 'Certificate of Islamic Studies',
    titleAr: 'شهادة الدراسات الإسلامية',
    programName: 'Sabeelun Najaah',
    orientation: 'landscape',
    description: 'Refined Islamic-inspired design with tasteful geometric corner patterns and decorative borders.',
    design: {
      backgroundColor: '#FEFCF5',
      primaryColor: '#1A3D2E',
      accentColor: '#B8963E',
      borderStyle: 'ornate',
      borderWidth: 4,
      bodyText: 'has successfully completed the sacred study of',
      bodyTextAr: 'أتمّ بتوفيق الله دراسة',
      fontFamily: 'arabic',
      patternStyle: 'geometric',
      headerStyle: 'centered',
      showWatermark: true,
      watermarkText: 'بسم الله الرحمن الرحيم',
      accentBand: false,
      showCertificateId: true,
      showQrCode: true,
      signatories: [
        { name: 'Program Director', title: 'Sabeelun Najaah' },
        { name: 'Academic Supervisor', title: 'Sabeelun Najaah' },
      ],
    },
    eligibilityConfig: { requireExamPass: true, minExamPercentage: 70 },
    thumbnail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
      <rect width="200" height="140" fill="#FEFCF5"/>
      <rect x="3" y="3" width="194" height="134" fill="none" stroke="#B8963E" stroke-width="2.5"/>
      <rect x="6" y="6" width="188" height="128" fill="none" stroke="#1A3D2E" stroke-width="0.8"/>
      <polygon points="3,3 18,3 3,18" fill="#B8963E" opacity="0.3"/>
      <polygon points="197,3 182,3 197,18" fill="#B8963E" opacity="0.3"/>
      <polygon points="3,137 18,137 3,122" fill="#B8963E" opacity="0.3"/>
      <polygon points="197,137 182,137 197,122" fill="#B8963E" opacity="0.3"/>
      <g fill="#B8963E" opacity="0.4">
        <rect x="85" y="9" width="4" height="4" transform="rotate(45 87 11)"/>
        <rect x="95" y="9" width="4" height="4" transform="rotate(45 97 11)"/>
        <rect x="105" y="9" width="4" height="4" transform="rotate(45 107 11)"/>
        <rect x="85" y="125" width="4" height="4" transform="rotate(45 87 127)"/>
        <rect x="95" y="125" width="4" height="4" transform="rotate(45 97 127)"/>
        <rect x="105" y="125" width="4" height="4" transform="rotate(45 107 127)"/>
      </g>
      <text x="100" y="30" text-anchor="middle" font-size="8" fill="#B8963E" font-family="serif">بسم الله الرحمن الرحيم</text>
      <text x="100" y="44" text-anchor="middle" font-size="7" fill="#1A3D2E" letter-spacing="1.5">SABEELUN NAJAAH</text>
      <text x="100" y="60" text-anchor="middle" font-size="12" fill="#B8963E" font-family="serif">شهادة الدراسات الإسلامية</text>
      <text x="100" y="73" text-anchor="middle" font-size="7.5" fill="#1A3D2E" font-weight="bold">Certificate of Islamic Studies</text>
      <line x1="55" y1="78" x2="145" y2="78" stroke="#B8963E" stroke-width="0.7"/>
      <text x="100" y="89" text-anchor="middle" font-size="5.5" fill="${GRAY}">This is to certify that</text>
      <text x="100" y="101" text-anchor="middle" font-size="9" fill="#1A3D2E" font-family="serif" font-weight="bold">Student Full Name</text>
      <text x="100" y="112" text-anchor="middle" font-size="5" fill="${GRAY}">has successfully completed the sacred study of</text>
      <text x="100" y="122" text-anchor="middle" font-size="7" fill="#B8963E" font-weight="bold">Sabeelun Najaah</text>
    </svg>`,
  },

  // ── 3. Modern Minimal ────────────────────────────────────────────────────
  {
    builtinId: 'modern-minimal',
    name: 'Modern Minimal Certificate',
    titleEn: 'Certificate of Achievement',
    titleAr: 'شهادة تقدير',
    programName: 'Sabeelun Najaah',
    orientation: 'landscape',
    description: 'Clean, simple, professional layout with a bold accent band and sans-serif typography.',
    design: {
      backgroundColor: '#FFFFFF',
      primaryColor: '#111827',
      accentColor: TEAL,
      borderStyle: 'minimal',
      borderWidth: 0,
      bodyText: 'has demonstrated outstanding achievement in',
      bodyTextAr: 'أثبت تميّزاً في',
      fontFamily: 'sans',
      patternStyle: 'lines',
      headerStyle: 'split',
      showWatermark: false,
      accentBand: true,
      showCertificateId: true,
      showQrCode: true,
      signatories: [{ name: 'Program Director', title: 'Sabeelun Najaah' }],
    },
    eligibilityConfig: { requireExamPass: true, minExamPercentage: 70 },
    thumbnail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
      <rect width="200" height="140" fill="#FFFFFF"/>
      <rect x="0" y="0" width="8" height="140" fill="${TEAL}"/>
      <rect x="8" y="0" width="192" height="3" fill="${GOLD}"/>
      <text x="115" y="30" text-anchor="middle" font-size="6" fill="#6B7280" letter-spacing="2">SABEELUN NAJAAH</text>
      <text x="115" y="55" text-anchor="middle" font-size="10" fill="#111827" font-weight="bold">Certificate of Achievement</text>
      <text x="115" y="67" text-anchor="middle" font-size="8" fill="${TEAL}">شهادة تقدير</text>
      <line x1="60" y1="73" x2="170" y2="73" stroke="#E5E7EB" stroke-width="0.8"/>
      <text x="115" y="84" text-anchor="middle" font-size="5.5" fill="#6B7280">This is to certify that</text>
      <text x="115" y="97" text-anchor="middle" font-size="10" fill="#111827" font-weight="bold">Student Full Name</text>
      <text x="115" y="108" text-anchor="middle" font-size="5" fill="#6B7280">has demonstrated outstanding achievement in</text>
      <text x="115" y="119" text-anchor="middle" font-size="7" fill="${TEAL}" font-weight="bold">Sabeelun Najaah</text>
      <line x1="60" y1="130" x2="110" y2="130" stroke="#D1D5DB" stroke-width="0.6"/>
      <line x1="120" y1="130" x2="170" y2="130" stroke="#D1D5DB" stroke-width="0.6"/>
    </svg>`,
  },

  // ── 4. Premium Achievement ───────────────────────────────────────────────
  {
    builtinId: 'premium-achievement',
    name: 'Premium Achievement Certificate',
    titleEn: 'Certificate of Excellence',
    titleAr: 'شهادة التميّز',
    programName: 'Sabeelun Najaah',
    orientation: 'portrait',
    description: 'Decorative premium design with layered gold borders, suitable for major program completion.',
    design: {
      backgroundColor: '#FDFAF0',
      primaryColor: '#1C2B1A',
      accentColor: GOLD,
      borderStyle: 'ornate',
      borderWidth: 5,
      bodyText: 'has achieved excellence and successfully completed',
      bodyTextAr: 'حقّق التميّز وأتمّ بنجاح',
      fontFamily: 'serif',
      patternStyle: 'floral',
      headerStyle: 'centered',
      showWatermark: true,
      watermarkText: 'Sabeelun Najaah',
      accentBand: false,
      showCertificateId: true,
      showQrCode: true,
      signatories: [
        { name: 'Program Director', title: 'Sabeelun Najaah' },
        { name: 'Academic Supervisor', title: 'Sabeelun Najaah' },
        { name: 'Lead Teacher', title: 'Sabeelun Najaah' },
      ],
    },
    eligibilityConfig: { requireExamPass: true, minExamPercentage: 70 },
    thumbnail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 200">
      <rect width="140" height="200" fill="#FDFAF0"/>
      <rect x="3" y="3" width="134" height="194" fill="none" stroke="${GOLD}" stroke-width="2.5"/>
      <rect x="6" y="6" width="128" height="188" fill="none" stroke="#1C2B1A" stroke-width="0.8"/>
      <rect x="9" y="9" width="122" height="182" fill="none" stroke="${GOLD}" stroke-width="0.5"/>
      <circle cx="3" cy="3" r="4" fill="${GOLD}" opacity="0.5"/>
      <circle cx="137" cy="3" r="4" fill="${GOLD}" opacity="0.5"/>
      <circle cx="3" cy="197" r="4" fill="${GOLD}" opacity="0.5"/>
      <circle cx="137" cy="197" r="4" fill="${GOLD}" opacity="0.5"/>
      <g fill="${GOLD}" opacity="0.35">
        <circle cx="50" cy="18" r="2.5"/><circle cx="60" cy="15" r="1.5"/>
        <circle cx="70" cy="18" r="2.5"/><circle cx="80" cy="15" r="1.5"/>
        <circle cx="90" cy="18" r="2.5"/>
      </g>
      <text x="70" y="38" text-anchor="middle" font-size="6" fill="#1C2B1A" letter-spacing="1.5">SABEELUN NAJAAH</text>
      <line x1="30" y1="43" x2="110" y2="43" stroke="${GOLD}" stroke-width="0.8"/>
      <text x="70" y="62" text-anchor="middle" font-size="13" fill="${GOLD}" font-family="serif">شهادة التميّز</text>
      <text x="70" y="76" text-anchor="middle" font-size="8.5" fill="#1C2B1A" font-family="serif" font-weight="bold">Certificate of Excellence</text>
      <line x1="30" y1="82" x2="110" y2="82" stroke="${GOLD}" stroke-width="0.8"/>
      <text x="70" y="96" text-anchor="middle" font-size="5.5" fill="${GRAY}">This is to certify that</text>
      <text x="70" y="112" text-anchor="middle" font-size="10" fill="#1C2B1A" font-family="serif" font-weight="bold">Student Full Name</text>
      <text x="70" y="124" text-anchor="middle" font-size="5" fill="${GRAY}">has achieved excellence and successfully completed</text>
      <text x="70" y="136" text-anchor="middle" font-size="7.5" fill="${GOLD}" font-weight="bold">Sabeelun Najaah</text>
      <line x1="20" y1="160" x2="55" y2="160" stroke="#1C2B1A" stroke-width="0.6"/>
      <line x1="85" y1="160" x2="120" y2="160" stroke="#1C2B1A" stroke-width="0.6"/>
      <line x1="47" y1="172" x2="93" y2="172" stroke="#1C2B1A" stroke-width="0.6"/>
      <g fill="${GOLD}" opacity="0.35">
        <circle cx="50" cy="185" r="2.5"/><circle cx="60" cy="182" r="1.5"/>
        <circle cx="70" cy="185" r="2.5"/><circle cx="80" cy="182" r="1.5"/>
        <circle cx="90" cy="185" r="2.5"/>
      </g>
    </svg>`,
  },

  // ── 5. Custom Blank ──────────────────────────────────────────────────────
  {
    builtinId: 'custom-blank',
    name: 'Custom Blank Template',
    titleEn: 'Certificate',
    titleAr: 'شهادة',
    programName: 'Sabeelun Najaah',
    orientation: 'landscape',
    description: 'A clean starting point for administrators who want to build their own design from scratch.',
    design: {
      backgroundColor: '#FFFFFF',
      primaryColor: '#202923',
      accentColor: GOLD,
      borderStyle: 'minimal',
      borderWidth: 1,
      bodyText: 'has successfully completed',
      bodyTextAr: 'أتمّ بنجاح',
      fontFamily: 'sans',
      patternStyle: 'none',
      headerStyle: 'centered',
      showWatermark: false,
      accentBand: false,
      showCertificateId: true,
      showQrCode: true,
      signatories: [{ name: 'Authorized Signatory', title: 'Title' }],
    },
    eligibilityConfig: { requireExamPass: false, minExamPercentage: 70 },
    thumbnail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
      <rect width="200" height="140" fill="#FFFFFF"/>
      <rect x="4" y="4" width="192" height="132" fill="none" stroke="#D1D5DB" stroke-width="1" stroke-dasharray="4 3"/>
      <line x1="96" y1="20" x2="104" y2="20" stroke="#D1D5DB" stroke-width="1.5"/>
      <line x1="100" y1="16" x2="100" y2="24" stroke="#D1D5DB" stroke-width="1.5"/>
      <text x="100" y="45" text-anchor="middle" font-size="7" fill="#9CA3AF" letter-spacing="1">YOUR INSTITUTION</text>
      <text x="100" y="65" text-anchor="middle" font-size="11" fill="#374151" font-weight="bold">Certificate</text>
      <text x="100" y="78" text-anchor="middle" font-size="8" fill="${GOLD}">شهادة</text>
      <text x="100" y="93" text-anchor="middle" font-size="5.5" fill="#9CA3AF">This is to certify that</text>
      <text x="100" y="106" text-anchor="middle" font-size="9" fill="#374151" font-weight="bold">Student Full Name</text>
      <text x="100" y="117" text-anchor="middle" font-size="5" fill="#9CA3AF">has successfully completed</text>
      <text x="100" y="128" text-anchor="middle" font-size="7" fill="#374151">Program Name</text>
    </svg>`,
  },
];

export function getBuiltinTemplate(builtinId: string): BuiltinTemplate | undefined {
  return BUILTIN_TEMPLATES.find((t) => t.builtinId === builtinId);
}

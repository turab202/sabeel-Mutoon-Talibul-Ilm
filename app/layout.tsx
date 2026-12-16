import type { Metadata } from 'next';
import { Amiri, DM_Sans, Fraunces, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { SabeelProvider } from '@/features/authentication/SabeelProvider';
import { QueryProvider } from '@/components/providers/QueryProvider';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
  preload: false,
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
  preload: false,
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
  preload: false,
});

const amiri = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-arabic',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: 'SABEEL — Sabeelun Najaah | Mutoon Talibul Ilm Platform',
  description:
    'Official digital learning, memorization, and revision platform for the Sabeelun Najaah Mutoon Talibul Ilm educational program.',
  openGraph: {
    title: 'SABEEL — Sabeelun Najaah | Mutoon Talibul Ilm Platform',
    description:
      'Official digital learning, memorization, and revision platform for the Sabeelun Najaah Mutoon Talibul Ilm educational program.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SABEEL — Sabeelun Najaah',
    description:
      'Structured digital learning, memorization, and revision platform for Sabeelun Najaah.',
  },
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${dmSans.variable} ${ibmPlexMono.variable} ${amiri.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#F7F5ED] text-[#202923]">
        <SabeelProvider>
          <QueryProvider>{children}</QueryProvider>
        </SabeelProvider>
      </body>
    </html>
  );
}

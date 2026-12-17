import type { Metadata } from 'next';
import './globals.css';
import { SabeelProvider } from '@/features/authentication/SabeelProvider';
import { QueryProvider } from '@/components/providers/QueryProvider';

// Google Fonts are loaded at runtime via <link> tags in the <head>
// rather than through next/font/google, which causes intermittent build
// failures on Vercel when the Google Fonts CDN is unreachable during compilation.
// Font CSS variables are set in globals.css.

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Amiri:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning className="min-h-screen bg-[#F7F5ED] text-[#202923]">
        <SabeelProvider>
          <QueryProvider>{children}</QueryProvider>
        </SabeelProvider>
      </body>
    </html>
  );
}

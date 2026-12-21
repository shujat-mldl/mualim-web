import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { ToastProvider } from '@/components/ui/Toast';
import './globals.css';

const plusJakartaSans = localFont({
  src: './fonts/plus-jakarta-sans-variable.woff2',
  weight: '400 800',
  style: 'normal',
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
  fallback: [
    '-apple-system',
    'BlinkMacSystemFont',
    'Segoe UI',
    'Roboto',
    'sans-serif',
  ],
});

const ibmPlexSans = localFont({
  src: './fonts/ibm-plex-sans-variable.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-ibm-plex-sans',
  display: 'swap',
  fallback: [
    '-apple-system',
    'BlinkMacSystemFont',
    'Segoe UI',
    'Roboto',
    'sans-serif',
  ],
});

const ibmPlexMono = localFont({
  src: [
    { path: './fonts/ibm-plex-mono-400.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ibm-plex-mono-500.woff2', weight: '500', style: 'normal' },
    { path: './fonts/ibm-plex-mono-600.woff2', weight: '600', style: 'normal' },
    { path: './fonts/ibm-plex-mono-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
  fallback: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
});

const notoNastaliqUrdu = localFont({
  src: [
    {
      path: './fonts/noto-nastaliq-urdu-400.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: './fonts/noto-nastaliq-urdu-700.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: './fonts/noto-nastaliq-urdu-700.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-noto-nastaliq-urdu',
  display: 'swap',
  fallback: ['Jameel Noori Nastaleeq', 'Urdu Typesetting', 'Tahoma', 'serif'],
});

function resolveMetadataBase(): URL {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000');
  try {
    return new URL(raw);
  } catch {
    return new URL('http://localhost:3000');
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: 'SpeakUp by Mualim — Speaking-First English Learning Platform',
    template: '%s | SpeakUp by Mualim',
  },
  applicationName: 'SpeakUp by Mualim',
  description:
    'SpeakUp by Mualim is a speaking-first, AI-coached English learning web application built for Pakistani school computer labs.',
  openGraph: {
    title: 'SpeakUp by Mualim — Speaking-First English Learning Platform',
    description:
      'Speaking-first, AI-coached English fluency platform built for Pakistani school computer labs.',
    siteName: 'SpeakUp by Mualim',
    type: 'website',
    images: [
      {
        url: '/brand/speakup-by-mualim-logo.jpeg',
        width: 2496,
        height: 1664,
        alt: 'SpeakUp by Mualim',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} ${notoNastaliqUrdu.variable}`}
    >
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

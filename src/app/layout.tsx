import type { Metadata } from 'next';
import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Noto_Nastaliq_Urdu,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { ToastProvider } from '@/components/ui/Toast';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

const notoNastaliqUrdu = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  variable: '--font-noto-nastaliq-urdu',
  display: 'swap',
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

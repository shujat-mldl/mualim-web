import type { Metadata } from 'next';
import { PublicTryStudioClient } from '@/components/features/commercial/PublicTryStudioClient';

export const metadata: Metadata = {
  title: {
    absolute: '3-Minute Interactive Demo | SpeakUp by Mualim',
  },
  description:
    'Test SpeakUp by Mualim instantly with zero login across Core Fluency, O-Level & Board, IELTS Band 8+, OET Healthcare, and Career Interviews.',
};

export default function PublicTryPage() {
  return <PublicTryStudioClient />;
}

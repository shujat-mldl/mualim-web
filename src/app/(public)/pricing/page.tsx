import type { Metadata } from 'next';
import { PublicPricingClient } from '@/components/features/commercial/PublicPricingClient';

export const metadata: Metadata = {
  title: {
    absolute: 'Plans, Exam Passes & Campus Licensing | SpeakUp by Mualim',
  },
  description:
    'Compare PKR and USD SpeakUp Exam Passes, free Direct Independent Learner access, and institutional campus seat licenses for schools, medical colleges, and universities.',
};

export default function PublicPricingPage() {
  return <PublicPricingClient />;
}

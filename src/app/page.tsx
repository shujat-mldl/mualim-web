import { redirect } from 'next/navigation';
import {
  getAuthenticatedUser,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  if (!isSupabaseServerConfigured()) {
    redirect('/login');
  }

  const user = await getAuthenticatedUser();

  if (user) {
    redirect('/dashboard');
  }

  redirect('/login');
}

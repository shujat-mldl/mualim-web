import { redirect } from 'next/navigation';
import {
  createSupabaseServerClient,
  getAuthenticatedUser,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

function isMissingRoleColumnError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  return (
    error.code === '42703' ||
    (error.message ?? '').toLowerCase().includes('role')
  );
}

export default async function HomePage() {
  if (!isSupabaseServerConfigured()) {
    redirect('/login');
  }

  const user = await getAuthenticatedUser();

  if (user) {
    const supabase = await createSupabaseServerClient();
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (
      !isMissingRoleColumnError(error) &&
      (profile?.role === 'teacher' || profile?.role === 'coordinator')
    ) {
      redirect('/teacher');
    }

    redirect('/dashboard');
  }

  redirect('/login');
}

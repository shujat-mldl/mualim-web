import { redirect } from 'next/navigation';
import {
  resolveAuthenticatedSessionContext,
  resolveDestinationForRole,
} from '@/lib/admin/auth';
import { isSupabaseServerConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  if (!isSupabaseServerConfigured()) {
    redirect('/login');
  }

  const sessionCtx = await resolveAuthenticatedSessionContext();

  if (sessionCtx) {
    redirect(resolveDestinationForRole(sessionCtx.role));
  }

  redirect('/login');
}

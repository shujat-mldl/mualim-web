import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from '@/types/database';

const PROTECTED_ROUTE_PREFIXES = [
  '/dashboard',
  '/learning-path',
  '/units',
  '/lessons',
  '/speaking-studio',
  '/practice',
  '/feedback',
  '/progress',
  '/placement',
  '/ielts',
  '/oet',
  '/career',
  '/olevel',
  '/teacher',
];

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const { pathname } = request.nextUrl;

  if (!url || !anonKey) {
    // Fail closed in production so unauthenticated users can never reach protected routes.
    if (process.env.NODE_ENV === 'production') {
      if (isProtectedRoute(pathname) || pathname.startsWith('/api/')) {
        return NextResponse.json(
          {
            error:
              'Authentication service is not configured. Please contact your school lab administrator.',
          },
          { status: 503 }
        );
      }
      if (pathname === '/') {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = '/login';
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next({ request });
    }

    // Local development preview bypass ONLY when NODE_ENV !== 'production'.
    return NextResponse.next({ request });
  }

  // Self-authenticating API routes verify sessions directly (authenticateSpeakingApi,
  // verify-school, register, evaluate, health), so skip redundant Auth RTT here.
  if (pathname.startsWith('/api/')) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedRoute(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && pathname === '/login') {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = '/dashboard';
    return NextResponse.redirect(dashboardUrl);
  }

  return supabaseResponse;
}

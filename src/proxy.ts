import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/lib/password';

/**
 * Lightweight presence guard for /admin/* pages.
 * Full cryptographic session + role/scope verification runs inside requireAdmin() and requireApiAdmin().
 */
export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token || token.length < 16) {
      const loginUrl = new URL('/admin/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }
  return NextResponse.next({ request });
}

export const config = {
  matcher: ['/admin/:path*'],
};

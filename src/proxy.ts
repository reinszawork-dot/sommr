import { NextResponse, type NextRequest } from 'next/server';

/**
 * Optimistic sign-in redirect: visitors without a session cookie are sent to the
 * sign-in page before any rendering starts. This is only a fast path — every page,
 * server action and API route still verifies the session itself.
 *
 * What's On, event pages, Explore, place pages, mood pages and shared day plans
 * (/plans/<id>) are deliberately public (so shared links and search engines can
 * open them) and are not listed here.
 */
export function proxy(request: NextRequest) {
  if (request.method !== 'GET' || request.cookies.has('sommr_session')) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  const url = new URL('/login', request.url);
  url.searchParams.set('next', pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/plans', '/plans/new', '/challenges', '/profile', '/onboarding', '/my-summer/:path*', '/submit/:path*', '/admin/:path*'],
};

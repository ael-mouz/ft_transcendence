import { NextRequest, NextResponse } from 'next/server';

// Some proxies turn the "(app)" folder in a script's address into "%28app%29". Next.js then can't find the
// scripts of pages like /profile/[username], and those pages stay blank.
const scripts = '/_next/static/chunks/app/%28app%29/';

/** Sends visitors without a session to the sign-in page before any of the page is sent. The pages stay static. */
export function middleware(request: NextRequest) {
  const { cookies, nextUrl } = request;
  if (nextUrl.pathname.startsWith(scripts)) {
    const script = nextUrl.clone();
    script.pathname = nextUrl.pathname.replace('%28', '(').replace('%29', ')');
    return NextResponse.rewrite(script);
  }
  if (cookies.has('access') || cookies.has('refresh')) return NextResponse.next();
  const signIn = nextUrl.clone();
  signIn.pathname = '/sign-in';
  signIn.search = '';
  return NextResponse.redirect(signIn);
}

export const config = {
  matcher: [
    '/_next/static/chunks/app/%28app%29/:path*',
    '/achievements/:path*',
    '/chat/:path*',
    '/dashboard/:path*',
    '/game/:path*',
    '/leaderboard/:path*',
    '/match/:path*',
    '/profile/:path*',
    '/settings/:path*',
    '/statistics/:path*',
  ],
};

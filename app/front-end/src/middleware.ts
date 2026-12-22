import { NextRequest, NextResponse } from 'next/server';

/** Sends visitors without a session to the sign-in page before any of the page is sent. The pages stay static. */
export function middleware(request: NextRequest) {
  const { cookies, nextUrl } = request;
  if (cookies.has('access') || cookies.has('refresh')) return NextResponse.next();
  const signIn = nextUrl.clone();
  signIn.pathname = '/sign-in';
  signIn.search = '';
  return NextResponse.redirect(signIn);
}

export const config = {
  matcher: [
    '/achievements/:path*',
    '/chat/:path*',
    '/dashboard/:path*',
    '/game/:path*',
    '/leaderboard/:path*',
    '/profile/:path*',
    '/settings/:path*',
    '/statistics/:path*',
  ],
};

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { DASHBOARD_HOME_PATH, SIGN_IN_PATH } from '@/constants/constant';

export default auth((request) => {
  const { pathname } = request.nextUrl;
  const isSignIn =
    pathname === SIGN_IN_PATH || pathname.startsWith(`${SIGN_IN_PATH}/`);

  if (isSignIn && request.auth?.user) {
    return NextResponse.redirect(new URL(DASHBOARD_HOME_PATH, request.nextUrl));
  }
});

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/associates/:path*',
    '/onboarding',
    '/auth/signin',
  ],
};
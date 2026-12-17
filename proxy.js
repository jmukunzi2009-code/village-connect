import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

const publicPaths = ['/', '/auth/signin', '/auth/error', '/api/auth', '/api/health', '/api/community/stats', '/api/public'];

function isPublicPath(pathname) {
  return publicPaths.some(path => pathname === path || pathname.startsWith(path + '/'));
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname)) return NextResponse.next();
  if (pathname.startsWith('/_next') || pathname.startsWith('/images') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

  if (!token) {
    const signInUrl = new URL('/auth/signin', request.url);
    signInUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (token.status === 'suspended' || token.status === 'deactivated') {
    return NextResponse.redirect(new URL('/auth/error?error=account_inactive', request.url));
  }

  if (pathname.startsWith('/admin')) {
    const roles = token.roles || [];
    if (!roles.includes('SUPER_ADMIN') && !roles.includes('PLATFORM_ADMIN')) {
      return NextResponse.redirect(new URL('/feed', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images|videos|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|ico)$).*)'],
};

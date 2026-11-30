import { NextRequest, NextResponse } from 'next/server';

const TOKEN_COOKIE = 'cloudops_token';
const PUBLIC_ROUTES = ['/login', '/register'];
// Routes réservées à certains rôles (le backend applique aussi ces règles via RolesGuard)
const ROLE_ROUTES: Record<string, string[]> = {
  '/users': ['ADMIN'],
};

function readPayload(token: string): { role?: string; exp?: number } | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part));
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(TOKEN_COOKIE)?.value;
  const payload = token ? readPayload(token) : null;
  const valid = !!payload && (!payload.exp || payload.exp * 1000 > Date.now());
  const isPublic = PUBLIC_ROUTES.some((r) => pathname.startsWith(r));

  if (!valid && !isPublic) {
    const url = new URL('/login', req.url);
    if (pathname !== '/') url.searchParams.set('next', pathname);
    const res = NextResponse.redirect(url);
    if (token) res.cookies.delete(TOKEN_COOKIE);
    return res;
  }

  if (valid && (isPublic || pathname === '/')) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  for (const [prefix, roles] of Object.entries(ROLE_ROUTES)) {
    if (pathname.startsWith(prefix) && !roles.includes(payload?.role ?? '')) {
      return NextResponse.redirect(new URL('/dashboard?forbidden=1', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  // Ignore les fichiers statiques et le proxy /api
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|icon.svg).*)'],
};

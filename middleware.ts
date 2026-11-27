import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, sessionFromToken } from '@/lib/session';

/** Lo que puede usar el maître (además de su pantalla /maitre). */
function maitreApiAllowed(path: string, method: string): boolean {
  if (path === '/api/logout') return true;
  if (path === '/api/send') return method === 'POST';
  if (path === '/api/settings') return method === 'GET';
  if (path === '/api/restaurants') return method === 'GET';
  if (path === '/api/dishes') return method === 'GET' || method === 'POST';
  if (path === '/api/menus') return method === 'GET' || method === 'POST';
  if (/^\/api\/menus\/\d{4}-\d{2}-\d{2}$/.test(path)) return method === 'GET';
  return false;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/login') || pathname.startsWith('/api/login')) return NextResponse.next();

  const session = await sessionFromToken(req.cookies.get(SESSION_COOKIE)?.value);
  const role = session?.role ?? null;

  if (!role) {
    if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (role === 'maitre') {
    if (pathname.startsWith('/api/')) {
      if (!maitreApiAllowed(pathname, req.method)) return NextResponse.json({ error: 'No permitido' }, { status: 403 });
    } else if (!pathname.startsWith('/maitre')) {
      const url = req.nextUrl.clone();
      url.pathname = '/maitre';
      url.search = '';
      return NextResponse.redirect(url);
    }
  }

  const headers = new Headers(req.headers);
  headers.set('x-role', role);
  if (role === 'maitre') headers.set('x-restaurant', session!.restaurant ?? 'talamanca');
  else headers.delete('x-restaurant');
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/|favicon|logos/|logo.jpg|logo-story.png|manifest.webmanifest|manifest-maitre.webmanifest|icon.svg).*)'],
};

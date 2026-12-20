/**
 * Middleware de Next.js (proxy). Es de EXPERIENCIA DE USUARIO, no de seguridad:
 * redirige según la sesión que se ve en las cookies. Cada endpoint del backend
 * valida token y rol por su cuenta.
 *
 * Dos hosts:
 * - Tienda (NEXT_PUBLIC_SITE_URL): páginas públicas, de usuario y de auth.
 *   /admin/* redirige al subdominio del panel.
 * - Panel (NEXT_PUBLIC_ADMIN_URL, p. ej. admin.cisnaturatienda.com):
 *   /productos, /ordenes, ... se reescriben a app/(admin)/admin/*.
 *   /login y la recuperación de contraseña se sirven ahí mismo.
 *   Cualquier otra ruta se manda a la tienda.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  ADMIN_AUTH_PATHS,
  ADMIN_INTERNAL_PREFIX,
  ADMIN_ROUTES,
  ADMIN_SECTIONS,
  ADMIN_URL,
  SITE_URL,
  isAdminHost,
  matchesRoute,
} from '@/lib/Hosts';

// Rutas de la tienda que requieren sesión
const protectedRoutes = ['/carrito', '/checkout', '/domicilio', '/perfil'];

// Rutas solo para usuarios sin sesión
const authRoutes = ['/login', '/register'];

interface Session {
  hasToken: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  /** Hay token pero user_data falta o está corrupto. */
  isCorrupt: boolean;
}

/** Payload del JWT sin verificar firma (solo para decidir redirecciones). */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload: unknown = JSON.parse(atob(base64));
    return typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function readSession(request: NextRequest): Session {
  const token = request.cookies.get('access_token')?.value;
  // El access token vence a los 30 min; con el refresh token vigente la sesión
  // sigue viva (el cliente la renueva con /auth/refresh en el primer 401).
  const refreshToken = request.cookies.get('refresh_token')?.value;
  const userDataCookie = request.cookies.get('user_data')?.value;

  let userData: Record<string, unknown> | null = null;
  if (userDataCookie) {
    try {
      const parsed: unknown = JSON.parse(userDataCookie);
      userData = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null;
    } catch {
      userData = null;
    }
  }

  const payload = token ? decodeJwtPayload(token) : null;
  const isAdmin = payload?.is_admin === true || (payload === null && userData?.is_admin === true);

  const hasToken = !!token || !!refreshToken;
  return {
    hasToken,
    isAuthenticated: hasToken && !!userData,
    isAdmin,
    isCorrupt: hasToken && !userData,
  };
}

/**
 * Origen público de la petición. request.url usa la dirección interna del servidor
 * (p. ej. 0.0.0.0:3000 detrás del proxy inverso), así que las redirecciones relativas
 * se construyen con el Host que vio el navegador.
 */
function publicOrigin(request: NextRequest): string {
  const host =
    request.headers.get('x-forwarded-host')?.split(',')[0].trim() ||
    request.headers.get('host') ||
    request.nextUrl.host;
  const proto =
    request.headers.get('x-forwarded-proto')?.split(',')[0].trim() ||
    request.nextUrl.protocol.replace(':', '');
  return `${proto}://${host}`;
}

function redirectTo(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, publicOrigin(request)));
}

function redirectToLogin(request: NextRequest, pathname: string, clearCookies: boolean) {
  const loginUrl = new URL('/login', publicOrigin(request));
  const target = `${pathname}${request.nextUrl.search}`;
  if (target !== '/') loginUrl.searchParams.set('redirect', target);

  const response = NextResponse.redirect(loginUrl);
  if (clearCookies) {
    response.cookies.delete('access_token');
    response.cookies.delete('refresh_token');
    response.cookies.delete('user_data');
  }
  return response;
}

function noIndex(response: NextResponse) {
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

// ==================== PANEL (admin.*) ====================

function handleAdminHost(request: NextRequest, pathname: string, session: Session) {
  // El panel no se indexa
  if (pathname === '/robots.txt') {
    return new NextResponse('User-agent: *\nDisallow: /\n', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  // URL canónica sin el prefijo interno: /admin/productos → /productos
  if (matchesRoute(pathname, ADMIN_INTERNAL_PREFIX)) {
    const cleanPath = pathname.slice(ADMIN_INTERNAL_PREFIX.length) || ADMIN_ROUTES.home;
    return redirectTo(request, `${cleanPath}${request.nextUrl.search}`);
  }

  // Login / recuperación de contraseña: se sirven en el subdominio
  if (ADMIN_AUTH_PATHS.some((route) => matchesRoute(pathname, route))) {
    if (pathname === '/login' && session.isAuthenticated && session.isAdmin) {
      return redirectTo(request, ADMIN_ROUTES.home);
    }
    return noIndex(NextResponse.next());
  }

  const isAdminSection = pathname === '/' || ADMIN_SECTIONS.some((route) => matchesRoute(pathname, route));
  if (!isAdminSection) {
    // Registro, carrito, productos públicos, etc. viven en la tienda
    return NextResponse.redirect(new URL(`${pathname}${request.nextUrl.search}`, SITE_URL));
  }

  if (!session.isAuthenticated) {
    return redirectToLogin(request, pathname, session.isCorrupt);
  }
  if (!session.isAdmin) {
    return NextResponse.redirect(new URL('/', SITE_URL));
  }

  if (pathname === '/') {
    return redirectTo(request, ADMIN_ROUTES.home);
  }

  const url = request.nextUrl.clone();
  url.pathname = `${ADMIN_INTERNAL_PREFIX}${pathname}`;
  return noIndex(NextResponse.rewrite(url));
}

// ==================== TIENDA ====================

function handleSiteHost(request: NextRequest, pathname: string, session: Session) {
  // El panel solo existe en su subdominio
  if (matchesRoute(pathname, ADMIN_INTERNAL_PREFIX)) {
    const adminPath = pathname.slice(ADMIN_INTERNAL_PREFIX.length) || ADMIN_ROUTES.home;
    return NextResponse.redirect(new URL(`${adminPath}${request.nextUrl.search}`, ADMIN_URL));
  }

  if (protectedRoutes.some((route) => matchesRoute(pathname, route)) && !session.isAuthenticated) {
    return redirectToLogin(request, pathname, session.isCorrupt);
  }

  if (authRoutes.some((route) => matchesRoute(pathname, route)) && session.isAuthenticated) {
    return redirectTo(request, '/');
  }

  return NextResponse.next();
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const session = readSession(request);

  return isAdminHost(host)
    ? handleAdminHost(request, pathname, session)
    : handleSiteHost(request, pathname, session);
}

export const config = {
  matcher: [
    /*
     * Todo excepto:
     * - api (route handlers)
     * - _next/static, _next/image (assets de Next)
     * - favicon.ico y archivos públicos con extensión de imagen
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};

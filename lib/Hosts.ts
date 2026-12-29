/**
 * URLs del sitio público y del panel de administración.
 *
 * El panel vive en su propio subdominio (NEXT_PUBLIC_ADMIN_URL). Las páginas
 * siguen en app/(admin)/admin/*, pero proxy.ts las sirve en el subdominio sin el
 * prefijo /admin: admin.cisnaturatienda.com/productos → app/(admin)/admin/productos.
 * En el dominio principal, /admin/* redirige al subdominio.
 *
 * Este archivo se importa desde proxy.ts (edge runtime): no uses APIs de Node.
 */

function normalizeUrl(value: string | undefined, fallback: string): string {
  return (value && value.trim() ? value.trim() : fallback).replace(/\/+$/, "");
}

export const SITE_URL = normalizeUrl(process.env.NEXT_PUBLIC_SITE_URL, "https://cisnaturatienda.com");
export const ADMIN_URL = normalizeUrl(process.env.NEXT_PUBLIC_ADMIN_URL, "https://admin.cisnaturatienda.com");

/** host[:puerto] del panel, p. ej. "admin.cisnaturatienda.com" o "admin.localhost:3000". */
export const ADMIN_HOST = new URL(ADMIN_URL).host.toLowerCase();

/** Prefijo interno de las páginas del panel dentro de app/. */
export const ADMIN_INTERNAL_PREFIX = "/admin";

/** Rutas del panel tal como se ven en el subdominio (sin /admin). */
export const ADMIN_ROUTES = {
  home: "/productos",
  products: "/productos",
  protocols: "/protocolos",
  orders: "/ordenes",
  order: (id: number | string) => `/ordenes/${id}`,
  users: "/users",
  user: (id: string) => `/users/${id}`,
  configuration: "/configuration",
} as const;

/** Secciones del panel: lo demás que llegue al subdominio se manda a la tienda. */
export const ADMIN_SECTIONS = [
  ADMIN_ROUTES.products,
  ADMIN_ROUTES.protocols,
  ADMIN_ROUTES.orders,
  ADMIN_ROUTES.users,
  ADMIN_ROUTES.configuration,
] as const;

/** Páginas de autenticación que también se sirven en el subdominio del panel. */
export const ADMIN_AUTH_PATHS = ["/login", "/recover-password", "/reset-password", "/verify-email-reset"] as const;

/** true si `pathname` es `route` o una subruta (`/perfil` coincide con `/perfil/editar`, no con `/perfiles`). */
export function matchesRoute(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

/** Compara contra el header Host (o X-Forwarded-Host detrás de un proxy). */
export function isAdminHost(host: string | null | undefined): boolean {
  if (!host) return false;
  return host.split(",")[0].trim().toLowerCase() === ADMIN_HOST;
}

/** true en el navegador cuando la página se abrió desde el subdominio del panel. */
export function isBrowserOnAdminHost(): boolean {
  return typeof window !== "undefined" && isAdminHost(window.location.host);
}

/** URL absoluta del panel, p. ej. adminUrl(ADMIN_ROUTES.orders). */
export function adminUrl(path: string = ADMIN_ROUTES.home): string {
  return `${ADMIN_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** URL absoluta de la tienda. */
export function siteUrl(path: string = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Valida el parámetro `redirect` de /login: solo rutas internas.
 * Rechaza `//evil.com`, `/\evil.com`, `https://...` y rutas con caracteres de control.
 */
export function safeRedirectPath(value: string | null | undefined, fallback: string = "/"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\\]/.test(value)) return fallback;
  try {
    // Si al resolverla cambia de origen, no es una ruta interna
    const resolved = new URL(value, "http://internal.invalid");
    if (resolved.origin !== "http://internal.invalid") return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

/** /login con `redirect` a la ruta actual (o la indicada) para volver después de iniciar sesión. */
export function loginPath(redirect?: string): string {
  const target =
    redirect ?? (typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : "/");
  return target && target !== "/" ? `/login?redirect=${encodeURIComponent(target)}` : "/login";
}

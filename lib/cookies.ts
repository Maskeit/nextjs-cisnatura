/**
 * Cookies de sesión legibles desde JS.
 *
 * - access_token / refresh_token: el backend los establece como HttpOnly. Además
 *   se guarda una copia legible (compatibilidad) que el interceptor de lib/api.ts
 *   envía como `Authorization: Bearer`. Si el navegador ya tiene la versión
 *   HttpOnly con el mismo nombre y dominio, ignora la copia y JS no puede leerla:
 *   en ese caso la sesión viaja solo por cookie (withCredentials).
 * - csrf_token: lo establece el backend (no HttpOnly); se reenvía en X-CSRF-Token.
 * - user_data: datos del usuario solo para la UI (SessionUser).
 *
 * NEXT_PUBLIC_COOKIE_DOMAIN (p. ej. ".cisnaturatienda.com") comparte la sesión
 * entre la tienda y el subdominio del panel. Vacío en desarrollo: cada host
 * (localhost / admin.localhost) mantiene su propia sesión.
 *
 * Nada de esto es un control de seguridad: el backend valida token y rol.
 */
import Cookies from "js-cookie";
import type { SessionTokens, SessionUser } from "@/interfaces/User";

export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";
export const USER_COOKIE = "user_data";
export const CSRF_TOKEN_COOKIE = "csrf_token";

const AUTH_COOKIES = [ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE, USER_COOKIE, CSRF_TOKEN_COOKIE] as const;

const COOKIE_DOMAIN = process.env.NEXT_PUBLIC_COOKIE_DOMAIN?.trim() || undefined;

// Duración igual a la del refresh token del backend (REFRESH_TOKEN_EXPIRE_DAYS).
// El access token vence antes; el interceptor lo renueva con /auth/refresh.
const SESSION_DAYS = 7;

const COOKIE_OPTIONS: Cookies.CookieAttributes = {
  expires: SESSION_DAYS,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  ...(COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {}),
};

/** Payload del JWT sin verificar firma (solo para UI; el backend verifica). */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    const payload: unknown = JSON.parse(json);
    return typeof payload === "object" && payload !== null ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Solo los campos que necesita la UI (no guarda nada más del backend). */
function toSessionUser(user: SessionUser): SessionUser {
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    email_verified: user.email_verified,
    is_admin: user.is_admin === true,
    ...(user.auth_provider ? { auth_provider: user.auth_provider } : {}),
    ...(user.profile_image ? { profile_image: user.profile_image } : {}),
  };
}

function isBrowser(): boolean {
  return typeof document !== "undefined";
}

export const cookieStorage = {
  /** Guarda la sesión después de login, registro con Google o refresh. */
  setAuth(tokens: Pick<SessionTokens, "access_token" | "refresh_token">, user?: SessionUser) {
    if (!isBrowser()) return;
    Cookies.set(ACCESS_TOKEN_COOKIE, tokens.access_token, COOKIE_OPTIONS);
    Cookies.set(REFRESH_TOKEN_COOKIE, tokens.refresh_token, COOKIE_OPTIONS);
    if (user) Cookies.set(USER_COOKIE, JSON.stringify(toSessionUser(user)), COOKIE_OPTIONS);
  },

  setUser(user: SessionUser) {
    if (!isBrowser()) return;
    Cookies.set(USER_COOKIE, JSON.stringify(toSessionUser(user)), COOKIE_OPTIONS);
  },

  /** undefined si no hay sesión o si el token solo existe como cookie HttpOnly. */
  getAccessToken(): string | undefined {
    return isBrowser() ? Cookies.get(ACCESS_TOKEN_COOKIE) : undefined;
  },

  getRefreshToken(): string | undefined {
    return isBrowser() ? Cookies.get(REFRESH_TOKEN_COOKIE) : undefined;
  },

  getCsrfToken(): string | undefined {
    return isBrowser() ? Cookies.get(CSRF_TOKEN_COOKIE) : undefined;
  },

  /**
   * Usuario para la UI. `is_admin` se toma del JWT cuando es legible
   * (es el claim que firma el backend) y si no, de user_data.
   */
  getUser(): SessionUser | null {
    if (!isBrowser()) return null;
    const raw = Cookies.get(USER_COOKIE);
    if (!raw) return null;
    try {
      const user = JSON.parse(raw) as SessionUser;
      const token = Cookies.get(ACCESS_TOKEN_COOKIE);
      const payload = token ? decodeJwtPayload(token) : null;
      if (payload && typeof payload.is_admin === "boolean") user.is_admin = payload.is_admin;
      return user;
    } catch {
      return null;
    }
  },

  isAdmin(): boolean {
    return this.getUser()?.is_admin === true;
  },

  /** Hay sesión si existe user_data (el token puede ser HttpOnly e ilegible). */
  isAuthenticated(): boolean {
    return this.getUser() !== null;
  },

  /**
   * Borra las cookies legibles. Las HttpOnly las borra el backend en /auth/logout.
   * Se borran con y sin dominio para limpiar también cookies antiguas host-only.
   */
  clearAuth() {
    if (!isBrowser()) return;
    for (const name of AUTH_COOKIES) {
      Cookies.remove(name, { path: "/" });
      if (COOKIE_DOMAIN) Cookies.remove(name, { path: "/", domain: COOKIE_DOMAIN });
    }
  },
};

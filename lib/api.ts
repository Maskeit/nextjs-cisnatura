/**
 * Cliente HTTP compartido (axios).
 *
 * Autenticación:
 * - withCredentials: el navegador envía las cookies HttpOnly del backend.
 * - Si hay una copia legible de access_token, se envía también como Bearer
 *   (el backend acepta ambos; con Bearer no se exige CSRF).
 * - csrf_token se reenvía en X-CSRF-Token (double-submit del backend).
 *
 * Errores:
 * - El backend anida los errores de negocio en `detail`; aquí se aplana para que
 *   en los catch `err.response.data` sea {success, status_code, message, error}.
 *   Usa los helpers de lib/ApiErrors.ts para leerlo.
 * - 401 con sesión activa: se intenta UNA renovación con /auth/refresh y se
 *   reintenta la petición. Si falla, se cierra la sesión y se redirige a /login.
 */
import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { RawApiErrorResponse } from "@/lib/ApiErrors";
import type { RefreshResponse } from "@/interfaces/User";
import { cookieStorage } from "@/lib/cookies";
import { handleSessionExpired } from "@/lib/session";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

/** Endpoints de /auth/: un 401 ahí es un error del formulario (credenciales, token de correo), no sesión expirada. */
function isAuthEndpoint(url: string | undefined): boolean {
  if (!url) return false;
  const path = url.startsWith("http") ? new URL(url).pathname : url;
  return /^\/?auth\//.test(path);
}

/** Códigos 401 que significan que la sesión ya no se puede renovar. */
const NON_REFRESHABLE_CODES = new Set(["TOKEN_REVOKED", "USER_NOT_FOUND"]);

function csrfHeaders(): Record<string, string> {
  const csrf = cookieStorage.getCsrfToken();
  return csrf ? { "X-CSRF-Token": csrf } : {};
}

// ==================== REFRESH (una sola petición a la vez) ====================

let refreshPromise: Promise<string | null> | null = null;

/**
 * Pide tokens nuevos. El backend toma el refresh_token de la cookie HttpOnly y,
 * si no llega, del body. Devuelve el nuevo access token o null si falló.
 */
async function refreshSession(): Promise<string | null> {
  const refreshToken = cookieStorage.getRefreshToken();
  const accessToken = cookieStorage.getAccessToken();
  try {
    // axios "pelado": no pasa por estos interceptores (evita bucles)
    const { data } = await axios.post<RefreshResponse>(
      `${API_URL}/auth/refresh`,
      refreshToken ? { refresh_token: refreshToken } : {},
      {
        withCredentials: true,
        headers: {
          "Content-Type": "application/json",
          ...csrfHeaders(),
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
      },
    );
    cookieStorage.setAuth(data.data);
    return data.data.access_token;
  } catch {
    return null;
  }
}

function refreshOnce(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshSession().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// ==================== INTERCEPTORES ====================

api.interceptors.request.use((config) => {
  if (typeof window === "undefined") return config;

  for (const [name, value] of Object.entries(csrfHeaders())) config.headers.set(name, value);

  // Un Authorization explícito (p. ej. AuthAPI.getMe) tiene prioridad
  if (!config.headers.has("Authorization")) {
    const token = cookieStorage.getAccessToken();
    if (token) config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<RawApiErrorResponse>) => {
    const response = error.response;

    // Aplanar {detail: {...}} → {...}
    if (response?.data && typeof response.data === "object" && "detail" in response.data) {
      const { detail } = response.data;
      if (detail && typeof detail === "object") response.data = detail;
    }

    if (response?.status !== 401 || typeof window === "undefined") {
      return Promise.reject(error);
    }

    const config = error.config as RetriableConfig | undefined;
    const hasSession = cookieStorage.isAuthenticated() || !!cookieStorage.getAccessToken();
    if (!config || isAuthEndpoint(config.url) || !hasSession) {
      return Promise.reject(error);
    }

    const data = response.data;
    const code = data && typeof data === "object" && "error" in data ? data.error : undefined;

    if (!config._retried && !(code && NON_REFRESHABLE_CODES.has(code))) {
      config._retried = true;
      const newToken = await refreshOnce();
      if (newToken) {
        config.headers.set("Authorization", `Bearer ${newToken}`);
        for (const [name, value] of Object.entries(csrfHeaders())) config.headers.set(name, value);
        return api(config);
      }
    }

    handleSessionExpired();
    return Promise.reject(error);
  },
);

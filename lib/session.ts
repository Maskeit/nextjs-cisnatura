/**
 * Limpieza de sesión del lado del cliente.
 * Sin dependencias de lib/api.ts para que el interceptor pueda usarla.
 */
import { cookieStorage } from "@/lib/cookies";

/** Datos de checkout que no deben sobrevivir a la sesión. */
const SESSION_LOCAL_STORAGE_KEYS = ["selected_address_id", "last_order_id"] as const;

/** Borra cookies legibles y datos de checkout en localStorage. */
export function clearSession(): void {
  cookieStorage.clearAuth();
  if (typeof window !== "undefined") {
    for (const key of SESSION_LOCAL_STORAGE_KEYS) localStorage.removeItem(key);
  }
}

let isRedirecting = false;

/**
 * Sesión expirada o inválida: limpia y redirige a /login con la ruta actual.
 * En el subdominio del panel, /login se sirve en el mismo subdominio.
 */
export function handleSessionExpired(): void {
  if (typeof window === "undefined" || isRedirecting) return;
  isRedirecting = true;

  clearSession();

  const currentPath = `${window.location.pathname}${window.location.search}`;
  const params = new URLSearchParams({ redirect: currentPath, session_expired: "true" });
  window.location.href = `/login?${params.toString()}`;
}

'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { AuthAPI } from '@/lib/Auth';
import type { SessionUser } from '@/interfaces/User';

/**
 * Sesión para la UI, leída de la cookie `user_data`.
 *
 * useSyncExternalStore con getServerSnapshot = null: en el servidor y en el
 * primer render del cliente (hidratación) no hay usuario, así el HTML coincide.
 * Justo después de hidratar React vuelve a leer la cookie y re-renderiza.
 * `isLoading` es true hasta ese momento: úsalo para no mostrar "Iniciar sesión"
 * a un usuario que sí tiene sesión.
 */

const SESSION_EVENT = 'cisnatura:session-changed';

let cachedRaw: string | null | undefined;
let cachedUser: SessionUser | null = null;

function readUser(): SessionUser | null {
    const user = AuthAPI.getCurrentUser();
    // Mantener la misma referencia mientras la cookie no cambie (useSyncExternalStore lo exige)
    const raw = user ? JSON.stringify(user) : null;
    if (raw !== cachedRaw) {
        cachedRaw = raw;
        cachedUser = user;
    }
    return cachedUser;
}

function subscribe(onChange: () => void): () => void {
    window.addEventListener(SESSION_EVENT, onChange);
    window.addEventListener('focus', onChange);
    return () => {
        window.removeEventListener(SESSION_EVENT, onChange);
        window.removeEventListener('focus', onChange);
    };
}

// Sentinela para distinguir "aún hidratando" de "sin sesión"
const HYDRATING = Symbol('hydrating');

/** Avisa a los componentes que usan useAuth que la sesión cambió. */
export function notifySessionChanged(): void {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(SESSION_EVENT));
}

export function useAuth() {
    const snapshot = useSyncExternalStore<SessionUser | null | typeof HYDRATING>(
        subscribe,
        readUser,
        () => HYDRATING,
    );

    const isLoading = snapshot === HYDRATING;
    const user = isLoading ? null : snapshot;

    const logout = useCallback(async () => {
        try {
            await AuthAPI.logoutAndClear();
            notifySessionChanged();
            toast.success('Sesión cerrada exitosamente');
        } catch (error) {
            console.error('Error during logout:', error);
            toast.error('Error al cerrar sesión');
        } finally {
            // Recarga completa para limpiar todo el estado en memoria
            window.location.href = '/login';
        }
    }, []);

    const checkAuth = useCallback(() => notifySessionChanged(), []);

    return {
        user,
        isLoading,
        isAuthenticated: user !== null,
        logout,
        checkAuth,
    };
}

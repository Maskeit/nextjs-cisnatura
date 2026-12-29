/**
 * Mensajes en español para los errores de Firebase Auth (por `code`).
 * Sin importar el SDK de Firebase: las páginas pueden usarlo sin cargarlo.
 */

export interface FirebaseAuthError {
    code: string;
    message: string;
}

// Mensajes en español para los códigos de error de Firebase Auth más comunes
const FIREBASE_ERROR_MESSAGES: Record<string, string> = {
    'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de terminar',
    'auth/cancelled-popup-request': 'Se canceló el inicio de sesión con Google',
    'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes e intenta de nuevo',
    'auth/network-request-failed': 'Error de conexión con Google. Verifica tu internet',
    'auth/too-many-requests': 'Demasiados intentos. Intenta de nuevo más tarde',
    'auth/user-disabled': 'Esta cuenta de Google fue deshabilitada',
    'auth/unauthorized-domain': 'Este dominio no está autorizado para iniciar sesión con Google',
    'auth/operation-not-allowed': 'El inicio de sesión con Google no está habilitado',
    'auth/account-exists-with-different-credential': 'Ya existe una cuenta con este correo usando otro método de inicio de sesión',
    'auth/internal-error': 'Error interno de Google. Intenta de nuevo',
};

/** Errores de Firebase que no merecen toast (el usuario canceló a propósito). */
const SILENT_FIREBASE_ERRORS = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

export function isFirebaseAuthError(error: unknown): error is FirebaseAuthError {
    return (
        typeof error === 'object' &&
        error !== null &&
        typeof (error as { code?: unknown }).code === 'string' &&
        (error as { code: string }).code.startsWith('auth/')
    );
}

export function getFirebaseErrorMessage(error: unknown): string | null {
    if (!isFirebaseAuthError(error)) return null;
    return FIREBASE_ERROR_MESSAGES[error.code] ?? 'Error al iniciar sesión con Google. Intenta de nuevo';
}

export function isSilentFirebaseError(error: unknown): boolean {
    return isFirebaseAuthError(error) && SILENT_FIREBASE_ERRORS.has(error.code);
}

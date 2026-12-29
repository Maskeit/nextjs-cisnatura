import { api } from '@/lib/api';
import { cookieStorage } from '@/lib/cookies';
import { clearSession } from '@/lib/session';
import type {
    UserRegister,
    UserLogin,
    UserResponse,
    LoginResponse,
    RegisterResponse,
    RefreshResponse,
    SessionUser,
    VerifyEmailResponse,
    ResendVerificationResponse,
    UserRecoverPassowordRequest,
    VerifyEmailResetResponse,
    UserRestePasswordResponse,
} from '@/interfaces/User';

export const AuthAPI = {
    // ==================== REGISTRO Y VERIFICACIÓN ====================

    async register(data: UserRegister): Promise<RegisterResponse> {
        const response = await api.post<RegisterResponse>('/auth/register', data);
        return response.data;
    },

    async verifyEmail(data: { token: string }): Promise<VerifyEmailResponse> {
        const response = await api.post<VerifyEmailResponse>('/auth/verify-email', data);
        return response.data;
    },

    async resendVerification(data: { email: string }): Promise<ResendVerificationResponse> {
        const response = await api.post<ResendVerificationResponse>('/auth/resend-verification', data);
        return response.data;
    },

    // ==================== SESIÓN ====================

    async login(data: UserLogin): Promise<LoginResponse> {
        const response = await api.post<LoginResponse>('/auth/login', data);
        return response.data;
    },

    /** El backend valida el ID token de Firebase y emite su propia sesión. */
    async loginWithGoogle(data: { firebase_token: string }): Promise<LoginResponse> {
        const response = await api.post<LoginResponse>('/auth/google-login', data);
        return response.data;
    },

    /** Renovación manual (el interceptor de lib/api.ts ya lo hace en los 401). */
    async refresh(): Promise<RefreshResponse> {
        const refreshToken = cookieStorage.getRefreshToken();
        const response = await api.post<RefreshResponse>(
            '/auth/refresh',
            refreshToken ? { refresh_token: refreshToken } : {},
        );
        cookieStorage.setAuth(response.data.data);
        return response.data;
    },

    async logout(): Promise<{ success: boolean; status_code: number; message: string }> {
        const response = await api.post('/auth/logout');
        return response.data;
    },

    /** GET /auth/me responde sin envoltorio {success, data}. */
    async getMe(token?: string): Promise<UserResponse> {
        const response = await api.get<UserResponse>('/auth/me', token
            ? { headers: { Authorization: `Bearer ${token}` } }
            : undefined);
        return response.data;
    },

    /** Guarda la sesión que devuelven login y google-login. */
    saveSession(data: LoginResponse['data']): void {
        cookieStorage.setAuth(data, data.user);
    },

    /**
     * Flujo completo de Google: popup de Firebase → /auth/google-login → guarda la sesión.
     * El backend crea la cuenta si no existe y siempre abre sesión.
     * Si el backend rechaza el token, también se cierra la sesión de Firebase.
     * Lanza el error de Firebase (con `code`) o el de axios.
     */
    async signInWithGoogle(): Promise<LoginResponse['data']> {
        // Import diferido: Firebase solo se descarga al pulsar el botón
        const { loginWithGoogle, signOutFirebase } = await import('@/lib/Firebase');
        const googleAuthData = await loginWithGoogle();
        try {
            const response = await this.loginWithGoogle({ firebase_token: googleAuthData.firebaseToken });
            this.saveSession(response.data);
            return response.data;
        } catch (error) {
            await signOutFirebase();
            throw error;
        }
    },

    // ==================== RECUPERACIÓN DE CONTRASEÑA ====================

    async recoverPassword(data: { email: string }): Promise<UserRecoverPassowordRequest> {
        const response = await api.post<UserRecoverPassowordRequest>('/auth/recover-password', data);
        return response.data;
    },

    async verifyEmailRecover(data: { token: string }): Promise<VerifyEmailResetResponse> {
        const response = await api.post<VerifyEmailResetResponse>('/auth/validate-email-reset', data);
        return response.data;
    },

    async resetPassword(data: { token: string; new_password: string }): Promise<UserRestePasswordResponse> {
        const response = await api.post<UserRestePasswordResponse>('/auth/reset-password', data);
        return response.data;
    },

    // ==================== HELPERS ====================

    /**
     * Cierre de sesión centralizado (no redirige; eso lo decide quien llama):
     * 1. Logout en el backend (revoca tokens y borra cookies HttpOnly).
     * 2. signOut de Firebase si el usuario entró con Google.
     * 3. Limpia cookies legibles y datos de checkout.
     */
    async logoutAndClear(): Promise<void> {
        const user = cookieStorage.getUser();
        try {
            await this.logout();
        } catch (error) {
            console.error('Error al cerrar sesión en el backend:', error);
        }

        if (user?.auth_provider === 'google') {
            try {
                // Import diferido: Firebase solo se carga si hace falta
                const { signOutFirebase } = await import('@/lib/Firebase');
                await signOutFirebase();
            } catch (error) {
                console.error('Error al cerrar sesión de Firebase:', error);
            }
        }

        clearSession();
    },

    getCurrentUser(): SessionUser | null {
        return cookieStorage.getUser();
    },

    isAuthenticated(): boolean {
        return cookieStorage.isAuthenticated();
    },
};

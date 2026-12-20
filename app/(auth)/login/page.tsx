"use client"

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowBigLeftDashIcon } from "lucide-react"
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthAPI } from "@/lib/Auth";
import { ERROR_MESSAGES, showApiError } from "@/lib/ApiErrors";
import { getFirebaseErrorMessage, isSilentFirebaseError } from "@/lib/FirebaseErrors";
import { ADMIN_ROUTES, isBrowserOnAdminHost, safeRedirectPath, siteUrl } from "@/lib/Hosts";
import type { LoginResponse, UserLogin } from "@/interfaces/User";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('session_expired') === 'true') {
      toast.error('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    }
    if (searchParams.get('registered') === 'true') {
      toast.success('Cuenta creada. Revisa tu correo para verificarla antes de iniciar sesión.');
    }
  }, [searchParams]);

  /** Después de guardar la sesión: valida el rol en el panel y redirige. */
  const finishLogin = async (data: LoginResponse['data'], welcome: string, description?: string) => {
    const { user } = data;
    const onAdminHost = isBrowserOnAdminHost();

    // En el subdominio del panel solo entran administradores (el backend lo valida de nuevo)
    if (onAdminHost && !user.is_admin) {
      await AuthAPI.logoutAndClear();
      const message = ERROR_MESSAGES.ADMIN_REQUIRED;
      setError(message);
      toast.error(message);
      return;
    }

    if (!user.email_verified) {
      toast.warning('Por favor verifica tu correo electrónico antes de continuar');
      router.push('/verify-email');
      return;
    }

    toast.success(welcome, description ? { description } : undefined);

    const fallback = onAdminHost ? ADMIN_ROUTES.home : '/';
    const redirect = safeRedirectPath(searchParams.get('redirect'), fallback);
    // Recarga completa para que el proxy y el Navbar lean la sesión nueva
    window.location.href = redirect;
  };

  const handleLogin = async (values: UserLogin) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await AuthAPI.login(values);
      AuthAPI.saveSession(response.data);
      await finishLogin(response.data, `¡Bienvenido, ${response.data.user.full_name}!`);
    } catch (err) {
      setError(showApiError(err, 'Error al iniciar sesión. Por favor intenta de nuevo.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await AuthAPI.signInWithGoogle();
      await finishLogin(
        data,
        `¡Bienvenido, ${data.user.full_name}!`,
        data.is_new_user ? 'Tu cuenta ha sido creada exitosamente' : 'Has iniciado sesión correctamente',
      );
    } catch (err) {
      if (isSilentFirebaseError(err)) return;
      const firebaseMessage = getFirebaseErrorMessage(err);
      if (firebaseMessage) {
        setError(firebaseMessage);
        toast.error(firebaseMessage);
      } else {
        setError(showApiError(err, 'Error al iniciar sesión con Google. Por favor intenta de nuevo.'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-muted flex min-h-svh flex-col justify-center items-center p-6 md:p-10">
      <div className="bg-muted w-full max-w-sm md:max-w-4xl">
        <div className="flex justify-center gap-2 md:justify-start mb-4">
          {/* <a> y URL absoluta: en el subdominio del panel "/" no es la tienda */}
          <a href={siteUrl('/')} className="flex items-center gap-2 font-medium hover:opacity-80 transition-opacity">
            <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
              <ArrowBigLeftDashIcon className="size-4" />
            </div>
            Volver a CISnatura
          </a>
        </div>
        <LoginForm
          onSubmit={handleLogin}
          onGoogleLogin={handleGoogleLogin}
          isLoading={isLoading}
          error={error} />
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="bg-muted flex min-h-svh flex-col justify-center items-center p-6 md:p-10">
        <div className="bg-muted w-full max-w-sm md:max-w-4xl">
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        </div>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}

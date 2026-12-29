"use client"

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowBigLeftDashIcon } from "lucide-react"
import { RegisterForm } from "@/components/auth/RegisterForm";
import { AuthAPI } from "@/lib/Auth";
import { showApiError } from "@/lib/ApiErrors";
import { getFirebaseErrorMessage, isSilentFirebaseError } from "@/lib/FirebaseErrors";
import type { UserRegister } from "@/interfaces/User";

export default function RegisterPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (values: UserRegister & { confirm_password: string }) => {
    setIsLoading(true);
    setError(null);

    try {
      // confirm_password solo existe en el formulario
      const registerData: UserRegister = {
        email: values.email,
        password: values.password,
        full_name: values.full_name,
      };

      await AuthAPI.register(registerData);

      toast.success('¡Cuenta creada exitosamente!', {
        description: 'Por favor verifica tu correo electrónico para activar tu cuenta.',
        duration: 5000,
      });
      router.push('/login?registered=true');
    } catch (err) {
      setError(showApiError(err, 'Error al crear la cuenta. Por favor intenta de nuevo.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // El backend crea la cuenta si no existe y abre sesión en ambos casos
      const data = await AuthAPI.signInWithGoogle();
      toast.success(
        data.is_new_user ? '¡Cuenta creada exitosamente!' : `¡Bienvenido de nuevo, ${data.user.full_name}!`,
      );
      // Recarga completa para que el proxy y el Navbar lean la sesión nueva
      window.location.href = '/';
    } catch (err) {
      if (isSilentFirebaseError(err)) return;
      const firebaseMessage = getFirebaseErrorMessage(err);
      if (firebaseMessage) {
        setError(firebaseMessage);
        toast.error(firebaseMessage);
      } else {
        setError(showApiError(err, 'Error al registrarse con Google. Por favor intenta de nuevo.'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div className="bg-muted w-full max-w-sm md:max-w-4xl">
        <div className="flex justify-center gap-2 md:justify-start mb-4">
          <Link href="/" className="flex items-center gap-2 font-medium hover:opacity-80 transition-opacity">
            <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
              <ArrowBigLeftDashIcon className="size-4" />
            </div>
            Volver a CISnatura
          </Link>
        </div>
        <RegisterForm
          onSubmit={handleRegister}
          onGoogleLogin={handleGoogleRegister}
          isLoading={isLoading}
          error={error} />
      </div>
    </div>
  )
}

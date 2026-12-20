"use client"

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AuthAPI } from "@/lib/Auth";
import { cookieStorage } from "@/lib/cookies";
import { getErrorMessage } from "@/lib/ApiErrors";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle, Mail } from "lucide-react";
import Link from "next/link";
import type { VerifyEmailResponse } from "@/interfaces/User";

export default function VerifyEmailContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get("token");
    
    const [verifyStatus, setVerifyStatus] = useState<"loading" | "success" | "error">("loading");
    const [verifyMessage, setVerifyMessage] = useState("");
    const [isResending, setIsResending] = useState(false);
    // El token es de un solo uso: StrictMode monta los efectos dos veces en desarrollo
    const verifiedTokenRef = useRef<string | null>(null);

    // Sin token no hay nada que verificar: se deriva en el render (sin setState en el efecto)
    const status = token ? verifyStatus : "error";
    const message = token ? verifyMessage : "Token de verificación no proporcionado";

    useEffect(() => {
        if (!token || verifiedTokenRef.current === token) return;
        verifiedTokenRef.current = token;

        AuthAPI.verifyEmail({ token })
            .then((response: VerifyEmailResponse) => {
                if (!response.data?.email_verified) return;
                setVerifyStatus("success");
                setVerifyMessage(response.message);

                const user = cookieStorage.getUser();
                toast.success(`¡Bienvenido${user?.full_name ? `, ${user.full_name}` : ''}!`, {
                    description: response.message,
                });
                setTimeout(() => router.push("/login"), 2000);
            })
            .catch((err) => {
                console.error("Error al verificar email:", err);
                const errorMessage = getErrorMessage(err, "Error al verificar el correo electrónico");
                setVerifyStatus("error");
                setVerifyMessage(errorMessage);
                toast.error(errorMessage);
            });
    }, [token, router]);

    const handleResendVerification = async () => {
        const user = cookieStorage.getUser();
        const email = user?.email;
        
        if (!email) {
            toast.error("No se pudo obtener el correo electrónico");
            return;
        }
        
        setIsResending(true);
        
        try {
            const response = await AuthAPI.resendVerification({ email });
            
            if (response.success) {
                toast.success("Correo de verificación reenviado", {
                    description: response.message,
                });
            } else {
                toast.error(response.message);
            }
        } catch (err) {
            console.error("Error al reenviar verificación:", err);
            // EMAIL_ALREADY_VERIFIED, TOO_MANY_REQUESTS (con tiempo de espera), etc.
            toast.error(getErrorMessage(err, "Error al reenviar el correo"));
        } finally {
            setIsResending(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
            <div className="w-full max-w-md space-y-8">
                {/* Logo */}
                <div className="flex flex-col items-center space-y-4">
                    <div className="rounded-lg flex items-center justify-center">
                        <Image 
                            src="/logocis.svg" 
                            alt="CISnatura Logo" 
                            width={120} 
                            height={120}
                            priority
                        />
                    </div>
                </div>

                {/* Content */}
                <div className="bg-background rounded-lg shadow-lg p-8 space-y-6">
                    {status === "loading" && (
                        <div className="flex flex-col items-center space-y-4">
                            <Loader2 className="h-16 w-16 text-primary animate-spin" />
                            <h2 className="text-2xl font-bold text-center">
                                Verificando tu correo
                            </h2>
                            <p className="text-muted-foreground text-center">
                                Por favor espera mientras verificamos tu cuenta...
                            </p>
                        </div>
                    )}

                    {status === "success" && (
                        <div className="flex flex-col items-center space-y-4">
                            <CheckCircle2 className="h-16 w-16 text-green-500" />
                            <h2 className="text-2xl font-bold text-center text-green-600">
                                ¡Verificación exitosa!
                            </h2>
                            <p className="text-muted-foreground text-center">
                                {message}
                            </p>
                            <p className="text-sm text-muted-foreground text-center">
                                Serás redirigido automáticamente...
                            </p>
                        </div>
                    )}

                    {status === "error" && (
                        <div className="flex flex-col items-center space-y-6">
                            <XCircle className="h-16 w-16 text-destructive" />
                            <h2 className="text-2xl font-bold text-center text-destructive">
                                Error de verificación
                            </h2>
                            <p className="text-muted-foreground text-center">
                                {message}
                            </p>
                            
                            <div className="w-full space-y-3">
                                <Button
                                    onClick={handleResendVerification}
                                    disabled={isResending}
                                    className="w-full"
                                    variant="default"
                                >
                                    {isResending ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            Reenviando...
                                        </>
                                    ) : (
                                        <>
                                            <Mail className="mr-2 h-5 w-5" />
                                            Reenviar correo de verificación
                                        </>
                                    )}
                                </Button>
                                
                                <Link href="/login" className="block">
                                    <Button variant="outline" className="w-full">
                                        Volver al inicio de sesión
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

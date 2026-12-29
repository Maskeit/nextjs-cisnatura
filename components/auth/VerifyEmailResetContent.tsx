"use client"

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthAPI } from "@/lib/Auth";
import { getErrorMessage } from "@/lib/ApiErrors";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";

export default function VerifyEmailResetContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get("token");
    
    const [verifyStatus, setVerifyStatus] = useState<"loading" | "success" | "error">("loading");
    const [verifyMessage, setVerifyMessage] = useState("");
    const [email, setEmail] = useState("");

    // Sin token no hay nada que validar: se deriva en el render (sin setState en el efecto)
    const status = token ? verifyStatus : "error";
    const message = token ? verifyMessage : "Token de verificación no proporcionado";

    useEffect(() => {
        if (!token) return;
        let ignore = false;

        AuthAPI.verifyEmailRecover({ token })
            .then((response) => {
                if (ignore || !response.data?.email) return;
                setVerifyStatus("success");
                setVerifyMessage("Token válido. Redirigiendo al formulario de reseteo...");
                setEmail(response.data.email);

                toast.success("Token verificado correctamente", {
                    description: "Serás redirigido al formulario de cambio de contraseña",
                });
                setTimeout(() => {
                    router.push(`/reset-password?token=${encodeURIComponent(token)}`);
                }, 2000);
            })
            .catch((err) => {
                if (ignore) return;
                console.error("Error al verificar token:", err);
                const errorMessage = getErrorMessage(err, "Error al verificar el token");
                setVerifyStatus("error");
                setVerifyMessage(errorMessage);
                toast.error(errorMessage);
            });

        return () => { ignore = true; };
    }, [token, router]);

    const handleRequestNewToken = () => {
        router.push("/recover-password");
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
                                Verificando token
                            </h2>
                            <p className="text-muted-foreground text-center">
                                Por favor espera mientras verificamos tu solicitud...
                            </p>
                        </div>
                    )}

                    {status === "success" && (
                        <div className="flex flex-col items-center space-y-4">
                            <CheckCircle2 className="h-16 w-16 text-green-500" />
                            <h2 className="text-2xl font-bold text-center text-green-600">
                                ¡Token Válido!
                            </h2>
                            <p className="text-muted-foreground text-center">
                                {message}
                            </p>
                            {email && (
                                <div className="bg-muted/50 rounded-md p-4 w-full">
                                    <p className="text-sm text-muted-foreground text-center">
                                        Cuenta: <span className="font-medium text-foreground">{email}</span>
                                    </p>
                                </div>
                            )}
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>Redirigiendo...</span>
                            </div>
                        </div>
                    )}

                    {status === "error" && (
                        <div className="flex flex-col items-center space-y-6">
                            <XCircle className="h-16 w-16 text-destructive" />
                            <h2 className="text-2xl font-bold text-center text-destructive">
                                Error al Verificar
                            </h2>
                            <p className="text-muted-foreground text-center">
                                {message}
                            </p>
                            
                            <div className="bg-destructive/10 border border-destructive/20 rounded-md p-4 w-full">
                                <p className="text-sm text-destructive text-center">
                                    El enlace puede haber expirado o ser inválido.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3 w-full">
                                <Button
                                    onClick={handleRequestNewToken}
                                    className="flex-1"
                                    variant="default"
                                >
                                    Solicitar Nuevo Enlace
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                                <Button
                                    onClick={() => router.push("/login")}
                                    variant="outline"
                                    className="flex-1"
                                >
                                    Volver al Login
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

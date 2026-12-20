"use client";

import { useState, useCallback } from "react";
import PaymentController from "@/lib/PaymentController";
import { getErrorMessage } from "@/lib/ApiErrors";
import type { CreateCheckoutSessionResponse, CreateStripeCheckoutRequest, StripePaymentInfo } from "@/interfaces/Payment";

type CheckoutSession = CreateCheckoutSessionResponse["data"];

export type CheckoutResult =
  | { session: CheckoutSession; error: null }
  | { session: null; error: string };

/**
 * Flujo de Stripe Checkout (hosted):
 * 1. createCheckout() pide la sesión al backend (lee el carrito de Redis).
 * 2. Se redirige a `session.url`.
 * 3. Stripe regresa a /checkout/stripe/success; el webhook crea la orden.
 *
 * Uso:
 * ```tsx
 * const { createCheckout } = useStripeCheckout();
 * const result = await createCheckout({ address_id: 1, payment_method: "stripe" });
 * if (result.session?.url) window.location.href = result.session.url;
 * else toast.error(result.error);
 * ```
 */
export function useStripeCheckout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  /** Devuelve la sesión o el mensaje de error (no depende del estado del render anterior). */
  const createCheckout = useCallback(async (data: CreateStripeCheckoutRequest): Promise<CheckoutResult> => {
    setIsLoading(true);
    setError(null);
    try {
      const session = await PaymentController.createStripeCheckoutSession(data);
      setSessionId(session.session_id);
      return { session, error: null };
    } catch (err) {
      console.error("Error creating Stripe checkout:", err);
      const message = getErrorMessage(err, "Error al crear la sesión de pago");
      setError(message);
      return { session: null, error: message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /** Información de una sesión (verificación después del pago). */
  const getSession = useCallback(async (id: string): Promise<StripePaymentInfo | null> => {
    setIsLoading(true);
    setError(null);
    try {
      return await PaymentController.getStripeSession(id);
    } catch (err) {
      console.error("Error fetching Stripe session:", err);
      setError(getErrorMessage(err, "Error al obtener información de la sesión de pago"));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setIsLoading(false);
    setError(null);
    setSessionId(null);
  }, []);

  return {
    isLoading,
    error,
    sessionId,
    createCheckout,
    getSession,
    reset,
  };
}

/**
 * Estado de una sesión de Stripe (páginas de éxito/cancelación).
 */
export function useStripeSession() {
  const [session, setSession] = useState<StripePaymentInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async (sessionId: string): Promise<StripePaymentInfo | null> => {
    if (!sessionId) {
      setError("No se proporcionó un session_id");
      return null;
    }

    setIsLoading(true);
    setError(null);
    try {
      const sessionInfo = await PaymentController.getStripeSession(sessionId);
      setSession(sessionInfo);
      return sessionInfo;
    } catch (err) {
      console.error("Error loading Stripe session:", err);
      setError(getErrorMessage(err, "Error al cargar la sesión de pago"));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { session, isLoading, error, loadSession };
}

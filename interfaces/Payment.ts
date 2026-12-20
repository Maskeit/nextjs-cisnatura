// ==================== STRIPE INTERFACES ====================

// Contrato heredado: las respuestas de /payments NO llevan status_code en el cuerpo.

/**
 * POST /payments/stripe/create-checkout-session
 */
export interface CreateCheckoutSessionResponse {
  success: boolean;
  message: string;
  data: {
    session_id: string;
    client_secret: string | null;
    url?: string | null;  // URL del checkout hosteado (si usas redirect)
  };
}

/**
 * Request para crear checkout session desde el carrito.
 * El backend calcula el envío; solo lee address_id, payment_method y notes.
 */
export interface CreateStripeCheckoutRequest {
  address_id?: number | null; // Requerido solo si el carrito tiene productos físicos (ADDRESS_REQUIRED)
  payment_method?: string;    // Siempre "stripe"
  shipping_cost?: number;     // Informativo: el backend no lo usa
  notes?: string;
}

/** POST /payments/stripe/recover-session/{id} (admin) */
export interface RecoverStripeSessionResponse {
  success: boolean;
  message: string;
  order_id: number | null;
}

/** GET /payments/stripe/session/{id} → data */
export interface StripePaymentInfo {
  session_id: string;
  payment_intent: string | null;
  payment_status: string;
  /** En pesos (el backend ya divide entre 100) */
  amount_total: number;
  currency: string;
  customer_email?: string | null;
}

/**
 * Respuesta del webhook de Stripe
 */
export interface StripeWebhookData {
  type: string;  // checkout.session.completed, payment_intent.succeeded, etc
  data: {
    object: {
      id: string;
      payment_status: string;
      metadata: {
        user_id?: string;
        address_id?: string;
        order_id?: string;
      };
    };
  };
}

// ==================== PAYMENT METHOD TYPES ====================

export type PaymentProvider = 'stripe';

export interface PaymentMethod {
  id: PaymentProvider;
  name: string;
  description: string;
  enabled: boolean;
  icon?: string;
}

// ==================== ERRORS ====================
// Códigos y mensajes en lib/ApiErrors.ts (una sola fuente).
export type StripeErrorCode = Extract<
  import("@/lib/ApiErrors").ApiErrorCode,
  | "PAYMENT_ERROR"
  | "PAYMENT_SESSION_NOT_FOUND"
  | "PAYMENT_NOT_COMPLETED"
  | "EMPTY_CART"
  | "ADDRESS_REQUIRED"
  | "ADDRESS_NOT_FOUND"
  | "INSUFFICIENT_STOCK"
  | "PRODUCT_NOT_FOUND"
  | "PROTOCOL_NOT_FOUND"
  | "ADMIN_REQUIRED"
  | "VALIDATION_ERROR"
>;

export type StripeApiError = import("@/lib/ApiErrors").ApiErrorBody;

/**
 * Errores de la API: códigos, mensajes en español y helpers de extracción.
 *
 * Contrato con el backend (api-cisnatura/src/core/exceptions.py):
 * - Errores de negocio: {"detail": {success, status_code, message, error, ...extra}}
 *   El interceptor de lib/api.ts aplana `detail`, así que en el catch
 *   `err.response.data` ya es {success, status_code, message, error}.
 * - Errores de validación (Pydantic): en la raíz, con `details`.
 * - CSRF (403) y mantenimiento (503): en la raíz, sin `detail`.
 *
 * ERROR_MESSAGES debe tener una entrada por cada miembro de ErrorCode en
 * api-cisnatura/src/enums.py. Si el backend agrega un código, agrégalo aquí.
 */
import { isAxiosError } from "axios";
import { toast } from "sonner";

export const ERROR_MESSAGES = {
  // Genéricos
  VALIDATION_ERROR: "Hay datos inválidos en el formulario",
  DATABASE_ERROR: "Error al guardar la información. Intenta de nuevo",
  FORBIDDEN: "No tienes permisos para realizar esta acción",
  MAINTENANCE_MODE: "El sitio está en mantenimiento. Intenta más tarde",
  CSRF_VALIDATION_FAILED: "Tu sesión no es válida. Recarga la página e intenta de nuevo",
  TOO_MANY_REQUESTS: "Demasiados intentos. Intenta de nuevo más tarde",
  INTERNAL_ERROR: "Error interno del servidor. Intenta más tarde",

  // Auth / tokens
  AUTHENTICATION_REQUIRED: "Debes iniciar sesión para continuar",
  ADMIN_REQUIRED: "No tienes permisos de administrador",
  INVALID_CREDENTIALS: "Correo o contraseña incorrectos",
  INVALID_PASSWORD: "La contraseña actual es incorrecta",
  INVALID_TOKEN: "El enlace o token es inválido o ya fue utilizado",
  INVALID_TOKEN_TYPE: "Token inválido",
  INVALID_REFRESH_TOKEN: "Tu sesión expiró. Inicia sesión nuevamente",
  REFRESH_TOKEN_REQUIRED: "Tu sesión expiró. Inicia sesión nuevamente",
  TOKEN_EXPIRED: "El enlace o la sesión expiró",
  TOKEN_REVOKED: "Tu sesión fue cerrada. Inicia sesión nuevamente",
  EMAIL_ALREADY_EXISTS: "Este correo ya está registrado",
  EMAIL_ALREADY_VERIFIED: "Este correo ya está verificado. Ya puedes iniciar sesión",
  EMAIL_NOT_EXISTS: "No existe una cuenta con este correo",
  EMAIL_NOT_VERIFIED: "Debes verificar tu correo antes de iniciar sesión",
  FIREBASE_TOKEN_EXPIRED: "La sesión de Google expiró. Intenta de nuevo",
  FIREBASE_TOKEN_INVALID: "No se pudo validar tu cuenta de Google",
  FIREBASE_TOKEN_REVOKED: "El acceso de Google fue revocado. Intenta de nuevo",
  FIREBASE_VERIFICATION_FAILED: "No se pudo verificar tu cuenta de Google",
  GOOGLE_AUTH_NOT_CONFIGURED: "El inicio de sesión con Google no está disponible",
  GOOGLE_USER_INFO_MISSING: "No se pudo obtener la información de tu cuenta de Google",

  // Usuarios
  USER_NOT_FOUND: "Usuario no encontrado",
  USER_INACTIVE: "Tu cuenta está inactiva. Contacta a soporte",
  USER_ALREADY_ACTIVE: "El usuario ya está activo",
  CANNOT_BAN_ADMIN: "No puedes banear a un administrador",
  CANNOT_BAN_SELF: "No puedes banearte a ti mismo",
  CANNOT_DELETE_ADMIN: "No puedes eliminar a un administrador",
  CANNOT_DELETE_SELF: "No puedes eliminarte a ti mismo",
  CANNOT_DEMOTE_SELF: "No puedes quitarte tus propios permisos de administrador",

  // Direcciones
  ADDRESS_NOT_FOUND: "Dirección no encontrada",
  ADDRESS_REQUIRED: "Selecciona una dirección de envío para continuar",
  MAX_ADDRESSES_REACHED: "Alcanzaste el límite de direcciones guardadas",

  // Catálogo
  CATEGORY_NOT_FOUND: "Categoría no encontrada",
  CATEGORY_HAS_PRODUCTS: "No se puede eliminar la categoría porque tiene productos asociados",
  PRODUCT_NOT_FOUND: "Producto no encontrado o no disponible",
  PRODUCT_HAS_ORDERS: "No se puede eliminar el producto porque tiene órdenes asociadas",
  INSUFFICIENT_STOCK: "No hay stock suficiente",
  DUPLICATE_NAME: "Ya existe un registro con ese nombre",
  DUPLICATE_SLUG: "Ya existe un registro con ese slug",
  GLOBAL_DISCOUNT_ACTIVE: "Desactiva el descuento global antes de agregar este descuento",
  DISCOUNT_NOT_FOUND: "El descuento no existe",
  OFFER_NOT_FOUND: "La oferta temporal no existe",

  // Protocolos
  PROTOCOL_NOT_FOUND: "Protocolo no encontrado",
  PROTOCOL_ACCESS_DENIED: "No tienes acceso a este protocolo",
  PROTOCOL_ALREADY_OWNED: "Ya tienes acceso a este protocolo",
  PROTOCOL_HAS_PURCHASES: "No se puede eliminar un protocolo que ya fue comprado. Usa 'Despublicar' para ocultarlo",
  PROTOCOL_HAS_NO_PHASES: "El protocolo debe tener al menos una fase para publicarse",
  PHASE_NOT_FOUND: "Fase no encontrada en este protocolo",
  CANNOT_DELETE_LAST_PHASE: "No se puede eliminar la única fase de un protocolo publicado",
  CATEGORY_HAS_PROTOCOLS: "No se puede eliminar la categoría porque tiene protocolos asociados",

  // Carrito / órdenes
  EMPTY_CART: "Tu carrito está vacío",
  ITEM_NOT_FOUND: "El producto ya no está en tu carrito",
  ORDER_NOT_FOUND: "Orden no encontrada",
  ORDER_NOT_PAID: "La orden debe estar pagada para notificar el envío",
  CANNOT_CANCEL_ORDER: "Esta orden ya no se puede cancelar",
  PENDING_ORDERS: "No puedes eliminar tu cuenta mientras tengas órdenes pendientes",

  // Pagos
  PAYMENT_ERROR: "Ocurrió un error al procesar el pago. Intenta de nuevo",
  PAYMENT_SESSION_NOT_FOUND: "No se encontró la sesión de pago",
  PAYMENT_NOT_COMPLETED: "El pago aún no se ha completado",
  INVALID_WEBHOOK_SIGNATURE: "Firma de webhook inválida",

  // Archivos
  FILE_NOT_FOUND: "Archivo no encontrado",
  FILE_SAVE_ERROR: "No se pudo guardar el archivo",
  FILE_TOO_LARGE: "El archivo es demasiado grande",
  DELETE_ERROR: "No se pudo eliminar el archivo",
  IMAGE_PROCESSING_ERROR: "No se pudo procesar la imagen",
  INVALID_CONTENT_TYPE: "Tipo de archivo no permitido",
  INVALID_FILE_FORMAT: "Formato de archivo inválido",
  INVALID_FILE_PATH: "Ruta de archivo inválida",
  INVALID_FILE_TYPE: "Tipo de archivo inválido",
} as const;

export type ApiErrorCode = keyof typeof ERROR_MESSAGES;

/**
 * Códigos cuyo mensaje del backend trae datos concretos (stock disponible,
 * cantidad de órdenes, nombre de la oferta, texto de mantenimiento configurado
 * por el admin...). Para estos se muestra el mensaje del backend; para el resto
 * se usa el texto de ERROR_MESSAGES, que no filtra detalles internos
 * (por ejemplo, errores de Stripe en inglés).
 */
const SERVER_MESSAGE_CODES: ReadonlySet<ApiErrorCode> = new Set<ApiErrorCode>([
  "VALIDATION_ERROR",
  "MAINTENANCE_MODE",
  "INSUFFICIENT_STOCK",
  "MAX_ADDRESSES_REACHED",
  "CATEGORY_HAS_PRODUCTS",
  "CATEGORY_HAS_PROTOCOLS",
  "PRODUCT_HAS_ORDERS",
  "PENDING_ORDERS",
  "GLOBAL_DISCOUNT_ACTIVE",
  "DISCOUNT_NOT_FOUND",
  "OFFER_NOT_FOUND",
  "DUPLICATE_NAME",
  "DUPLICATE_SLUG",
  "FILE_TOO_LARGE",
]);

export const CONNECTION_ERROR_MESSAGE =
  "No se pudo conectar con el servidor. Verifica tu conexión a internet";
export const GENERIC_ERROR_MESSAGE = "Ocurrió un error inesperado. Intenta de nuevo";

export interface ValidationErrorDetail {
  field: string;
  message: string;
  type: string;
  input?: unknown;
}

/** Cuerpo de error ya aplanado por el interceptor de lib/api.ts. */
export interface ApiErrorBody {
  success: false;
  status_code: number;
  message: string;
  error: ApiErrorCode | string;
  details?: ValidationErrorDetail[];
  retry_after?: number;
  data?: Record<string, unknown>;
}

/** Forma cruda de la respuesta de error antes de pasar por el interceptor. */
export type RawApiErrorResponse = ApiErrorBody | { detail: ApiErrorBody | string };

export interface ParsedApiError {
  /** false si no hubo respuesta del servidor (red caída, CORS, timeout). */
  hasResponse: boolean;
  status?: number;
  code?: string;
  /** Mensaje del backend tal como llegó (puede faltar). */
  serverMessage?: string;
  details?: ValidationErrorDetail[];
  retryAfter?: number;
  data?: Record<string, unknown>;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isKnownErrorCode(code: unknown): code is ApiErrorCode {
  return typeof code === "string" && code in ERROR_MESSAGES;
}

/** Extrae la información útil de cualquier error lanzado por axios. */
export function parseApiError(err: unknown): ParsedApiError {
  if (!isAxiosError(err)) return { hasResponse: false };
  if (!err.response) return { hasResponse: false };

  const { status } = err.response;
  let body: unknown = err.response.data;
  // Por si el error no pasó por el interceptor (p. ej. una instancia distinta de axios)
  if (isObject(body) && "detail" in body) body = body.detail;

  if (typeof body === "string") {
    // FastAPI devuelve {"detail": "Not Found"} en rutas inexistentes
    return { hasResponse: true, status };
  }
  if (!isObject(body)) return { hasResponse: true, status };

  return {
    hasResponse: true,
    status,
    code: typeof body.error === "string" ? body.error : undefined,
    serverMessage: typeof body.message === "string" && body.message ? body.message : undefined,
    details: Array.isArray(body.details) ? (body.details as ValidationErrorDetail[]) : undefined,
    retryAfter: typeof body.retry_after === "number" ? body.retry_after : undefined,
    data: isObject(body.data) ? body.data : undefined,
  };
}

/** Código de error del backend (`error`), si existe. */
export function getErrorCode(err: unknown): string | undefined {
  return parseApiError(err).code;
}

export function getErrorStatus(err: unknown): number | undefined {
  return parseApiError(err).status;
}

/** true si el backend respondió 401 o AUTHENTICATION_REQUIRED. */
export function isAuthError(err: unknown): boolean {
  const { status, code } = parseApiError(err);
  return status === 401 || code === "AUTHENTICATION_REQUIRED";
}

function formatRetryAfter(seconds: number): string {
  if (seconds < 60) return `${seconds} segundos`;
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? "1 minuto" : `${minutes} minutos`;
}

/**
 * Mensaje en español para mostrar al usuario.
 *
 * Prioridad:
 * 1. Sin respuesta del servidor → error de conexión.
 * 2. Código con mensaje dinámico del backend (ver SERVER_MESSAGE_CODES) → mensaje del backend.
 * 3. Código conocido → ERROR_MESSAGES.
 * 4. Mensaje del backend → ese mensaje.
 * 5. `fallback` o mensaje genérico.
 */
export function getErrorMessage(err: unknown, fallback: string = GENERIC_ERROR_MESSAGE): string {
  const parsed = parseApiError(err);
  if (!parsed.hasResponse) return isAxiosError(err) ? CONNECTION_ERROR_MESSAGE : fallback;

  const { code, serverMessage, retryAfter } = parsed;

  if (code === "TOO_MANY_REQUESTS" && retryAfter) {
    return `Demasiados intentos. Intenta de nuevo en ${formatRetryAfter(retryAfter)}`;
  }
  if (isKnownErrorCode(code)) {
    if (SERVER_MESSAGE_CODES.has(code) && serverMessage) return serverMessage;
    return ERROR_MESSAGES[code];
  }
  return serverMessage ?? fallback;
}

/** Errores de validación por campo (VALIDATION_ERROR con `details`). */
export function getValidationDetails(err: unknown): ValidationErrorDetail[] {
  const { code, details } = parseApiError(err);
  return code === "VALIDATION_ERROR" && details ? details : [];
}

/**
 * Muestra el error al usuario y devuelve el mensaje (para el estado `error` del formulario).
 * - VALIDATION_ERROR con `details`: un toast por campo.
 * - Resto: un solo toast con getErrorMessage().
 */
export function showApiError(err: unknown, fallback: string = GENERIC_ERROR_MESSAGE): string {
  const message = getErrorMessage(err, fallback);
  const details = getValidationDetails(err);
  if (details.length > 0) {
    for (const detail of details) toast.error(detail.message);
  } else {
    toast.error(message);
  }
  return message;
}

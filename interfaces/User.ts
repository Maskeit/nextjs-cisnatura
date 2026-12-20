export interface UserRegister {
    email: string;
    password: string;
    full_name: string;
}

export interface UserLogin {
    email: string;
    password: string;
}

export interface UserResponse {
    id: string;
    email: string;
    full_name: string;
    is_active: boolean;
    is_admin: boolean;
    email_verified: boolean;
    email_verified_at: string | null;
    auth_provider?: string;
    profile_image?: string | null;
    created_at: string;
    updated_at: string | null;
}

/**
 * Usuario que devuelven /auth/login y /auth/google-login (subconjunto de UserResponse).
 * Es lo que se guarda en la cookie `user_data` para la UI. No tomes decisiones de
 * seguridad con estos campos: el backend valida la sesión y el rol.
 */
export interface SessionUser {
    id: string;
    email: string;
    full_name: string;
    email_verified: boolean;
    is_admin: boolean;
    /** Solo en /auth/google-login */
    auth_provider?: string;
    /** Solo en /auth/google-login */
    profile_image?: string | null;
}

export interface SessionTokens {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
}

export interface LoginResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: SessionTokens & {
        user: SessionUser;
        /** Solo en /auth/google-login */
        is_new_user?: boolean;
    };
}

/** POST /auth/refresh */
export interface RefreshResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: SessionTokens;
}

export interface RegisterResponse {
    success: boolean;
    status_code: number;
    message: string;
    data?: {
        user_id: string;
        email: string;
        email_verified: boolean;
    };
    error?: string;
}

export interface VerifyEmailResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: {
        email_verified: boolean;
    };
}

export interface ResendVerificationResponse {
    success: boolean;
    status_code: number;
    message: string;
}

// ==================== ERROR TYPES ====================
// Los tipos y mensajes de error viven en lib/ApiErrors.ts (una sola fuente).
export type { ApiErrorBody as ApiErrorResponse, ValidationErrorDetail, RawApiErrorResponse } from "@/lib/ApiErrors";

// ==================== USER PROFILE TYPES ====================

export interface UserProfileResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: UserResponse;
}

export interface UserOrderSummary {
    id: number;
    status: string;
    total: number;
    created_at: string;
}

export interface UserProfileSummary {
    profile: UserResponse;
    total_orders: number;
    completed_orders: number;
    pending_orders: number;
    total_spent: number;
    total_addresses: number;
    has_default_address: boolean;
    last_order: UserOrderSummary | null;
}

export interface UserProfileSummaryResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: UserProfileSummary;
}

export interface UserUpdateProfile {
    full_name?: string;
}

export interface UserChangePassword {
    current_password: string;
    new_password: string;
    confirm_password: string;
}

export interface UserChangePasswordResponse {
    success: boolean;
    status_code: number;
    message: string;
}

export interface UserDeleteResponse {
    success: boolean;
    status_code: number;
    message: string;
}

//====== RECUPERAR CONTRASENA PASOS ============
// Primero solicitar cambio con email de verificacion
export interface UserRecoverPassowordRequest {
    success: boolean;
    status_code: number;
    message: string;
    data: {
        user_id: string;
        email: string;
        email_verified: boolean;
    };
}
export interface VerifyEmailResetResponse {
    success: boolean;
    message: string;
    data: {
        email: string;
    };
}
export interface UserRestePasswordResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: {
        email: string;
    };
}
// ==================== ADMIN USER TYPES ====================

export interface UserAdminDetails extends UserResponse {
    total_orders: number;
    total_spent: number;
    total_addresses: number;
    recent_orders: UserOrderSummary[];
}

export interface UserAdminDetailsResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: UserAdminDetails;
}

export interface UserAdminListItem extends UserResponse {
    total_orders: number;
    total_spent: number;
    total_addresses: number;
}

export interface UserPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
}

export interface UserAdminListResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: {
        users: UserAdminListItem[];
        pagination: UserPagination;
    };
}

export interface UserAdminListParams {
    page?: number;
    limit?: number;
    search?: string;
    is_active?: boolean;
    is_admin?: boolean;
    email_verified?: boolean;
    created_from?: string;
    created_to?: string;
}

export interface UserAdminUpdate {
    full_name?: string;
    is_active?: boolean;
    is_admin?: boolean;
    email_verified?: boolean;
}

export interface UserBanRequest {
    reason?: string;
}

export interface UserBanResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: {
        user_id: string;
        email: string;
        is_active: boolean;
        reason?: string;
    };
}

export interface UserUnbanResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: {
        user_id: string;
        email: string;
        is_active: boolean;
    };
}

export interface TopSpender {
    user_id: string;
    email: string;
    full_name: string;
    total_orders: number;
    total_spent: number;
}

export interface UserStatsResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: {
        total_users: number;
        active_users: number;
        inactive_users: number;
        admin_users: number;
        verified_users: number;
        unverified_users: number;
        new_users_today: number;
        new_users_this_week: number;
        new_users_this_month: number;
        top_spenders: TopSpender[];
    };
}

// Error codes específicos de usuarios (subconjunto de ApiErrorCode)
export type UserErrorCode = Extract<
    import("@/lib/ApiErrors").ApiErrorCode,
    | "AUTHENTICATION_REQUIRED"
    | "FORBIDDEN"
    | "INVALID_PASSWORD"
    | "PENDING_ORDERS"
    | "CANNOT_DEMOTE_SELF"
    | "CANNOT_BAN_ADMIN"
    | "CANNOT_BAN_SELF"
    | "CANNOT_DELETE_ADMIN"
    | "CANNOT_DELETE_SELF"
    | "USER_NOT_FOUND"
    | "EMAIL_NOT_EXISTS"
    | "VALIDATION_ERROR"
>;

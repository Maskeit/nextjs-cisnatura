export interface ProductDiscount {
    original_price: number;
    discounted_price: number;
    discount_percentage: number;
    discount_name: string;
    discount_source: 'global' | 'category' | 'product' | 'seasonal';
    savings: number;
    is_active: boolean;
}

export interface Product {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    original_price?: number;
    price: number;
    stock: number;
    category_id: number;
    image_url: string | null;
    created_at: string | null;
    is_active?: boolean;
    updated_at?: string | null;
    discount?: ProductDiscount | null;
    has_discount?: boolean;
}

export interface Pagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
}

export interface ProductsResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: {
        products: Product[];
        pagination: Pagination;
    };
}

export interface ProductResponse {
    success: boolean;
    status_code: number;
    message: string;
    data: Product;
}

// ==================== AUTH ====================
export interface AuthHeaders {
  Authorization: string; // "Bearer {token}"
}

// ==================== PRODUCTS ADMIN ====================

// Producto con campos de admin (incluye is_active)
export interface AdminProduct {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category_id: number;
  image_url: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

// Lista de productos (admin)
export interface AdminListProductsParams {
  page?: number;
  limit?: number;
  category_id?: number;
  search?: string;
  min_price?: number;
  max_price?: number;
  is_active?: boolean;
}

export interface AdminListProductsResponse {
  success: boolean;
  status_code: number;
  message: string;
  data: {
    products: AdminProduct[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      total_pages: number;
      has_next: boolean;
      has_prev: boolean;
    };
  };
}

// Crear producto
export interface CreateProductRequest {
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category_id: number;
  image_url?: string | null;
}

export interface CreateProductResponse {
  success: boolean;
  status_code: number;
  message: string;
  data: {
    id: number;
    name: string;
    slug: string;
    description: string;
    price: number;
    stock: number;
    category_id: number;
    image_url: string | null;
    is_active: boolean;
    created_at: string | null;
  };
}

// Actualizar producto
export interface UpdateProductRequest {
  name?: string;
  slug?: string;
  description?: string;
  price?: number;
  stock?: number;
  category_id?: number;
  image_url?: string | null;
  is_active?: boolean;
}

export interface UpdateProductResponse {
  success: boolean;
  status_code: number;
  message: string;
  data: AdminProduct;
}

// Desactivar producto
export interface DesactivateProductResponse{
  success: boolean;
  status_code: number;
  message: string;
  data: {
    id: number;
    name: string;
    is_active: boolean;
  };
}
export interface DeleteProductResponse {
  success: boolean;
  status_code: number;
  message: string;
  data: {
    id: number;
    name: string;
    had_orders: boolean;
    order_count:number;
  };
}

// ==================== ERRORS ====================
// Códigos y mensajes en lib/ApiErrors.ts (una sola fuente).
export type AdminErrorCode = Extract<
  import("@/lib/ApiErrors").ApiErrorCode,
  | "ADMIN_REQUIRED"
  | "FORBIDDEN"
  | "PRODUCT_NOT_FOUND"
  | "PRODUCT_HAS_ORDERS"
  | "CATEGORY_NOT_FOUND"
  | "CATEGORY_HAS_PRODUCTS"
  | "DUPLICATE_NAME"
  | "DUPLICATE_SLUG"
  | "VALIDATION_ERROR"
  | "AUTHENTICATION_REQUIRED"
  | "TOKEN_EXPIRED"
  | "TOKEN_REVOKED"
>;

export type ApiError = import("@/lib/ApiErrors").ApiErrorBody;

// ==================== CATEGORIES ====================

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  created_at: string | null;
  is_active?: boolean;
}

export interface CategoryListResponse {
  success: boolean;
  status_code: number;
  message: string;
  data: {
    categories: Category[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      total_pages: number;
      has_next: boolean;
      has_prev: boolean;
    };
  };
}

export interface CreateCategoryRequest {
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
}

export interface UpdateCategoryRequest {
  name?: string;
  slug?: string;
  description?: string | null;
  image_url?: string | null;
  is_active?: boolean;
}

export interface CategoryResponse {
  success: boolean;
  status_code: number;
  message: string;
  data: {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    is_active: boolean;
    created_at: string | null;
  };
}
// ================== Categories y products para desplegables ==================

export interface SimpleList {
  id: number;
  name: string;
}

export interface ListCategoriesDrop {
  success: boolean;
  status_code: number;
  message: string;
  data: {
    categories: SimpleList[];
  };
}

export interface ListProductsDrop {
  success: boolean;
  status_code: number;
  message: string;
  data: {
    products: SimpleList[];
  };
}


// ==================== UPLOADS ====================

export interface UploadImageResponse {
  success: boolean;
  status_code: number;
  message: string;
  data: {
    file_url: string;
    file_name: string;
    file_size: number;
  };
}

// ==================== API WRAPPER ====================
// Generic response type
export type ApiResponse<T> = 
  | (T & { success: true })
  | ApiError;
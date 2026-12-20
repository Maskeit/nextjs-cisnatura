import type { AxiosProgressEvent } from "axios";
import { api } from "@/lib/api";
import { 
  ProductsResponse,
  ProductResponse,
  AdminListProductsParams,
  AdminListProductsResponse,
  CreateProductRequest,
  CreateProductResponse,
  UpdateProductRequest,
  UpdateProductResponse,
  DeleteProductResponse,
  CategoryListResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  CategoryResponse,
  UploadImageResponse,
  DesactivateProductResponse
} from "@/interfaces/Products";

interface ProductFilters {
  page?: number;
  limit?: number;
  category_id?: number;
  search?: string;
  min_price?: number;
  max_price?: number;
}

class ProductController {
  /**
   * Obtener productos con filtros y paginación
   * @param filters - Filtros opcionales para la consulta
   * @returns Promise con la respuesta de productos
   */
  static fetchProducts = async (filters: ProductFilters = {}): Promise<ProductsResponse> => {
    const {
      page = 1,
      limit = 20,
      category_id,
      search,
      min_price,
      max_price,
    } = filters;

    // Construir parámetros, solo incluir los que tienen valor
    const params: Record<string, string | number> = {
      page,
      limit,
    };

    if (category_id !== undefined) {
      params.category_id = category_id;
    }

    if (search) {
      params.search = search.trim();
    }

    if (min_price !== undefined && min_price >= 0) {
      params.min_price = min_price;
    }

    if (max_price !== undefined && max_price >= 0) {
      params.max_price = max_price;
    }

    const response = await api.get("products/", { params });
    return response.data;
  };

  /**
   * Buscar productos por nombre
   * @param searchTerm - Término de búsqueda
   * @param page - Número de página
   * @param limit - Productos por página
   */
  static searchProducts = async (
    searchTerm: string,
    page: number = 1,
    limit: number = 20
  ): Promise<ProductsResponse> => {
    return this.fetchProducts({ search: searchTerm, page, limit });
  };

  /**
   * Obtener productos por categoría
   * @param categoryId - ID de la categoría
   * @param page - Número de página
   * @param limit - Productos por página
   */
  static getProductsByCategory = async (
    categoryId: number,
    page: number = 1,
    limit: number = 20
  ): Promise<ProductsResponse> => {
    return this.fetchProducts({ category_id: categoryId, page, limit });
  };

  /**
   * Obtener productos por rango de precio
   * @param minPrice - Precio mínimo
   * @param maxPrice - Precio máximo
   * @param page - Número de página
   * @param limit - Productos por página
   */
  static getProductsByPriceRange = async (
    minPrice: number,
    maxPrice: number,
    page: number = 1,
    limit: number = 20
  ): Promise<ProductsResponse> => {
    return this.fetchProducts({ min_price: minPrice, max_price: maxPrice, page, limit });
  };

  /**
   * Obtener un producto por ID
   * @param productId - ID del producto
   * @returns Promise con el producto
   */
  static getProductById = async (productId: number): Promise<ProductResponse> => {
    const response = await api.get(`/products/${productId}`);
    return response.data;
  };

  /**
   * Obtener un producto por slug
   * @param slug - Slug del producto
   * @returns Promise con el producto
   */
  static getProductBySlug = async (slug: string): Promise<ProductResponse> => {
    const response = await api.get(`/products/slug/${slug}`);
    return response.data;
  };

  // ==================== ADMIN METHODS ====================

  /**
   * Listar todos los productos (admin) - incluye productos inactivos
   * @param params - Parámetros de filtrado y paginación
   * @returns Promise con la respuesta de productos de admin
   */
  static adminListAll = async (params: AdminListProductsParams = {}): Promise<AdminListProductsResponse> => {
    const queryParams: Record<string, string | number | boolean> = {};

    if (params.page !== undefined) queryParams.page = params.page;
    if (params.limit !== undefined) queryParams.limit = params.limit;
    if (params.category_id !== undefined) queryParams.category_id = params.category_id;
    if (params.search) queryParams.search = params.search.trim();
    if (params.min_price !== undefined) queryParams.min_price = params.min_price;
    if (params.max_price !== undefined) queryParams.max_price = params.max_price;
    if (params.is_active !== undefined) queryParams.is_active = params.is_active;

    const response = await api.get("/products/admin/all", { params: queryParams });
    return response.data;
  };

  /**
   * Crear un nuevo producto (admin)
   * @param data - Datos del producto a crear
   * @returns Promise con la respuesta del producto creado
   */
  static adminCreate = async (data: CreateProductRequest): Promise<CreateProductResponse> => {
    const response = await api.post("/products/", data);
    return response.data;
  };

  /**
   * Actualizar un producto existente (admin)
   * @param productId - ID del producto a actualizar
   * @param data - Datos a actualizar
   * @returns Promise con la respuesta del producto actualizado
   */
  static adminUpdate = async (
    productId: number, 
    data: UpdateProductRequest
  ): Promise<UpdateProductResponse> => {
    const response = await api.put(`/products/${productId}`, data);
    return response.data;
  };

  /**
   * Eliminar un producto (admin) - soft delete
   * @param productId - ID del producto a eliminar
   * @returns Promise con la respuesta de eliminación
   */
  static adminDesactivate = async (productId: number): Promise<DesactivateProductResponse> => {
    const response = await api.delete(`/products/${productId}`);
    return response.data;
  };

  /**
   * Eliminar un producto permanente - hard delete
   * @param force bool default: false Ejemplo: ?force=true
   * @returns Promise con la respuesta de eliminacion
   */
  static adminDelete = async (productId: number): Promise<DeleteProductResponse> => {
    const response = await api.delete(`/products/admin/${productId}/permanent`)
    return response.data;
  }

  // ==================== CATEGORY METHODS ====================

  /**
   * Listar todas las categorías activas
   * @param params - Parámetros de paginación y búsqueda
   * @returns Promise con la lista de categorías
   */
  static getCategories = async (params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<CategoryListResponse> => {
    const queryParams: Record<string, string | number> = {};
    
    if (params?.page !== undefined) queryParams.page = params.page;
    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.search) queryParams.search = params.search.trim();

    const response = await api.get("/products/categories", { params: queryParams });
    return response.data;
  };

  /**
   * Obtener una categoría por ID
   * @param categoryId - ID de la categoría
   * @returns Promise con los datos de la categoría
   */
  static getCategoryById = async (categoryId: number): Promise<CategoryResponse> => {
    const response = await api.get(`/products/categories/${categoryId}`);
    return response.data;
  };

  /**
   * Crear una nueva categoría (admin)
   * @param data - Datos de la categoría a crear
   * @returns Promise con la categoría creada
   */
  static createCategory = async (data: CreateCategoryRequest): Promise<CategoryResponse> => {
    const response = await api.post("/products/categories", data);
    return response.data;
  };

  /**
   * Actualizar una categoría existente (admin)
   * @param categoryId - ID de la categoría a actualizar
   * @param data - Datos a actualizar
   * @returns Promise con la categoría actualizada
   */
  static updateCategory = async (
    categoryId: number,
    data: UpdateCategoryRequest
  ): Promise<CategoryResponse> => {
    const response = await api.put(`/products/categories/${categoryId}`, data);
    return response.data;
  };

  /**
   * Eliminar una categoría (admin) - soft delete
   * @param categoryId - ID de la categoría a eliminar
   * @returns Promise con la respuesta de eliminación
   */
  static deleteCategory = async (categoryId: number): Promise<CategoryResponse> => {
    const response = await api.delete(`/products/categories/${categoryId}`);
    return response.data;
  };

  // ==================== UPLOAD METHODS ====================

  /**
   * Subir imagen de producto (admin)
   * @param file - Archivo de imagen a subir
   * @param onUploadProgress - Callback para el progreso de subida
   * @returns Promise con la URL de la imagen subida
   */
  static uploadProductImage = async (
    file: File,
    onUploadProgress?: (progressEvent: AxiosProgressEvent) => void
  ): Promise<UploadImageResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/uploads/products', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    
    return response.data;
  };
}

export default ProductController;
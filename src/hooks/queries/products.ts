import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  CreateProductPayload,
  ProductDetail,
  ProductsListResponse,
  ProductsQueryParams,
  ProductActivityResponse,
  ProductSearchParams,
  SimilarProductsResponse,
  TakenSpotsResponse,
  UpdateProductPayload,
} from '@/types/api';

export const productKeys = {
  all: ['products'] as const,
  list: (params?: ProductsQueryParams) => ['products', params ?? {}] as const,
  detail: (id: number) => ['product', id] as const,
  takenSpots: (id: number) => ['product', id, 'taken-spots'] as const,
};

export function useProducts(params?: ProductsQueryParams) {
  return useQuery<ProductsListResponse>({
    queryKey: productKeys.list(params),
    queryFn: async () => {
      const cleanParams: Record<string, string | number> = {};
      if (params?.status) cleanParams.status = params.status;
      if (params?.category) cleanParams.category = params.category;
      if (params?.city) cleanParams.city = params.city;
      if (params?.rule) cleanParams.rule = params.rule;
      if (params?.page) cleanParams.page = params.page;
      if (params?.page_size) cleanParams.page_size = params.page_size;

      const { data } = await api.get<ProductsListResponse>('/products', {
        params: cleanParams,
      });
      return data;
    },
    staleTime: 20_000,
    refetchInterval: 30_000,
  });
}

export function useProduct(id: number | null | undefined) {
  return useQuery<ProductDetail>({
    queryKey: productKeys.detail(id ?? 0),
    queryFn: async () => {
      const { data } = await api.get<ProductDetail>(`/products/${id}`);
      return data;
    },
    enabled: Boolean(id && Number.isFinite(id)),
    staleTime: 15_000,
    retry: (failureCount, error: unknown) => {
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 1;
    },
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation<ProductDetail, Error, CreateProductPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<ProductDetail>('/products', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export function useUpdateProduct(id: number) {
  const queryClient = useQueryClient();

  return useMutation<ProductDetail, Error, UpdateProductPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.patch<ProductDetail>(
        `/products/${id}`,
        payload
      );
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(productKeys.detail(id), updated);
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export interface TakenSpotsData {
  taken: number[];
  paid: number[];
  reserved: number[];
}

export function useTakenSpots(
  productId: number | null | undefined,
  enabled = true
) {
  return useQuery<TakenSpotsData>({
    queryKey: productKeys.takenSpots(productId ?? 0),
    queryFn: async () => {
      try {
        const { data } = await api.get<TakenSpotsResponse>(
          `/products/${productId}/taken-spots`
        );
        const taken = Array.isArray(data?.taken) ? data.taken : [];
        const paid = Array.isArray(data?.paid) ? data.paid : taken;
        const reserved = Array.isArray(data?.reserved) ? data.reserved : [];
        return { taken, paid, reserved };
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 404 || status === 405) {
          return { taken: [], paid: [], reserved: [] };
        }
        throw err;
      }
    },
    enabled: enabled && Boolean(productId && Number.isFinite(productId)),
    staleTime: 8_000,
    refetchInterval: 10_000,
    retry: false,
  });
}

export interface ReactivateProductPayload {
  start_at?: string;
  end_at?: string;
  activate?: boolean;
}

export function useInfiniteProducts(params?: Omit<ProductsQueryParams, 'page'>) {
  const pageSize = params?.page_size ?? 8;
  return useInfiniteQuery<ProductsListResponse>({
    queryKey: ['products', 'infinite', params ?? {}] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const cleanParams: Record<string, string | number> = {
        page: Number(pageParam) || 1,
        page_size: pageSize,
      };
      if (params?.status) cleanParams.status = params.status;
      if (params?.category) cleanParams.category = params.category;
      if (params?.city) cleanParams.city = params.city;
      if (params?.rule) cleanParams.rule = params.rule;

      const { data } = await api.get<ProductsListResponse>('/products', {
        params: cleanParams,
      });
      return data;
    },
    getNextPageParam: (lastPage) => {
      const loaded = lastPage.page * lastPage.page_size;
      return loaded < lastPage.total ? lastPage.page + 1 : undefined;
    },
    staleTime: 20_000,
  });
}

export function useReactivateProduct() {
  const queryClient = useQueryClient();

  return useMutation<
    ProductDetail,
    Error,
    { id: number; payload?: ReactivateProductPayload }
  >({
    mutationFn: async ({ id, payload }) => {
      const { data } = await api.post<ProductDetail>(
        `/products/${id}/reactivate`,
        payload ?? { activate: true }
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export function useActivateProduct() {
  const queryClient = useQueryClient();

  return useMutation<ProductDetail, Error, number>({
    mutationFn: async (id) => {
      const { data } = await api.post<ProductDetail>(
        `/products/${id}/activate`
      );
      return data;
    },
    onSuccess: (updated, id) => {
      queryClient.setQueryData(productKeys.detail(id), updated);
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation<{ product_id: number; deleted: boolean }, Error, number>({
    mutationFn: async (id) => {
      const { data } = await api.delete<{ product_id: number; deleted: boolean }>(
        `/products/${id}`
      );
      return data;
    },
    onSuccess: (_res, id) => {
      queryClient.removeQueries({ queryKey: productKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export function useProductSearch(params: ProductSearchParams, enabled = true) {
  const q = params.q.trim();
  return useQuery<ProductsListResponse>({
    queryKey: ['products', 'search', { ...params, q }] as const,
    queryFn: async () => {
      const clean: Record<string, string | number> = {
        q,
        page: params.page ?? 1,
        page_size: params.page_size ?? 20,
      };
      if (params.category) clean.category = params.category;
      if (params.city) clean.city = params.city;
      if (params.status) clean.status = params.status;
      const { data } = await api.get<ProductsListResponse>('/products/search', {
        params: clean,
      });
      return data;
    },
    enabled: enabled && q.length > 0,
    staleTime: 15_000,
  });
}

export function useInfiniteProductSearch(
  params: Omit<ProductSearchParams, 'page'>,
  enabled = true
) {
  const q = params.q.trim();
  const pageSize = params.page_size ?? 8;
  return useInfiniteQuery<ProductsListResponse>({
    queryKey: ['products', 'search', 'infinite', { ...params, q, pageSize }] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const clean: Record<string, string | number> = {
        q,
        page: Number(pageParam) || 1,
        page_size: pageSize,
      };
      if (params.category) clean.category = params.category;
      if (params.city) clean.city = params.city;
      if (params.status) clean.status = params.status;
      const { data } = await api.get<ProductsListResponse>('/products/search', {
        params: clean,
      });
      return data;
    },
    getNextPageParam: (lastPage) => {
      const loaded = lastPage.page * lastPage.page_size;
      if (lastPage.items.length < pageSize || loaded >= lastPage.total) {
        return undefined;
      }
      return lastPage.page + 1;
    },
    enabled: enabled && q.length > 0,
    staleTime: 15_000,
  });
}

export function useSimilarProducts(
  productId: number | null | undefined,
  limit = 4,
  enabled = true
) {
  return useQuery<SimilarProductsResponse>({
    queryKey: ['product', productId ?? 0, 'similar', limit] as const,
    queryFn: async () => {
      const { data } = await api.get<SimilarProductsResponse>(
        `/products/${productId}/similar`,
        { params: { limit } }
      );
      return data;
    },
    enabled: enabled && Boolean(productId && Number.isFinite(productId)),
    staleTime: 60_000,
  });
}

export function useProductActivity(
  productId: number | null | undefined,
  limit = 5,
  enabled = true
) {
  return useQuery<ProductActivityResponse>({
    queryKey: ['product', productId ?? 0, 'activity', limit] as const,
    queryFn: async () => {
      const { data } = await api.get<ProductActivityResponse>(
        `/products/${productId}/activity`,
        { params: { limit } }
      );
      return data;
    },
    enabled: enabled && Boolean(productId && Number.isFinite(productId)),
    staleTime: 20_000,
    refetchInterval: 30_000,
  });
}

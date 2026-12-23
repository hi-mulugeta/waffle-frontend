import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  CloseProductResponse,
  DrawOut,
  VerifyDrawResponse,
} from '@/types/api';
import { productKeys } from './products';

export const drawKeys = {
  detail: (productId: number) => ['draw', productId] as const,
  verify: (productId: number) => ['draw', 'verify', productId] as const,
};

export function useCloseProduct() {
  const queryClient = useQueryClient();

  return useMutation<CloseProductResponse, Error, number>({
    mutationFn: async (productId) => {
      const { data } = await api.post<CloseProductResponse>(
        `/products/${productId}/close`
      );
      return data;
    },
    onSuccess: (_res, productId) => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export function useRunDraw() {
  const queryClient = useQueryClient();

  return useMutation<DrawOut, Error, number>({
    mutationFn: async (productId) => {
      const { data } = await api.post<DrawOut>(`/products/${productId}/draw`);
      return data;
    },
    onSuccess: (draw, productId) => {
      queryClient.setQueryData(drawKeys.detail(productId), draw);
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      queryClient.invalidateQueries({ queryKey: drawKeys.verify(productId) });
      queryClient.invalidateQueries({ queryKey: ['me', 'wins'] });
    },
  });
}

export function useDraw(productId: number | null | undefined, enabled = true) {
  return useQuery<DrawOut>({
    queryKey: drawKeys.detail(productId ?? 0),
    queryFn: async () => {
      const { data } = await api.get<DrawOut>(`/products/${productId}/draw`);
      return data;
    },
    enabled: enabled && Boolean(productId && Number.isFinite(productId)),
    retry: (failureCount, error: unknown) => {
      const status = (error as { status?: number })?.status;
      if (status === 404) return false;
      return failureCount < 1;
    },
  });
}

export function useVerifyDraw(
  productId: number | null | undefined,
  enabled = true
) {
  return useQuery<VerifyDrawResponse>({
    queryKey: drawKeys.verify(productId ?? 0),
    queryFn: async () => {
      const { data } = await api.get<VerifyDrawResponse>(
        `/products/${productId}/draw/verify`
      );
      return data;
    },
    enabled: enabled && Boolean(productId && Number.isFinite(productId)),
    staleTime: 60_000,
    retry: (failureCount, error: unknown) => {
      const status = (error as { status?: number })?.status;
      if (status === 404) return false;
      return failureCount < 1;
    },
  });
}

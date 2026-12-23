import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { DeliveryOut, UpsertDeliveryPayload } from '@/types/api';
import { productKeys } from './products';

export const deliveryKeys = {
  detail: (productId: number) => ['delivery', productId] as const,
};

export function useDelivery(
  productId: number | null | undefined,
  enabled = true
) {
  return useQuery<DeliveryOut>({
    queryKey: deliveryKeys.detail(productId ?? 0),
    queryFn: async () => {
      const { data } = await api.get<DeliveryOut>(
        `/products/${productId}/delivery`
      );
      return data;
    },
    enabled: enabled && Boolean(productId && Number.isFinite(productId)),
    retry: (failureCount, error: unknown) => {
      const status = (error as { status?: number })?.status;
      if (status === 404 || status === 403) return false;
      return failureCount < 1;
    },
  });
}

export function useUpsertDelivery(productId: number) {
  const queryClient = useQueryClient();

  return useMutation<DeliveryOut, Error, UpsertDeliveryPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<DeliveryOut>(
        `/products/${productId}/delivery`,
        payload
      );
      return data;
    },
    onSuccess: (delivery) => {
      queryClient.setQueryData(deliveryKeys.detail(productId), delivery);
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      queryClient.invalidateQueries({ queryKey: ['me', 'wins'] });
    },
  });
}

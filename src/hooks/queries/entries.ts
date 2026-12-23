import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  AllMyEntriesResponse,
  CreateEntryPayload,
  CreateEntryResponse,
  MyProductEntriesResponse,
} from '@/types/api';
import { productKeys } from './products';

export const entryKeys = {
  myForProduct: (productId: number) => ['entries', 'my', productId] as const,
  allMy: ['me', 'entries'] as const,
};

export function useCreateEntry(productId: number) {
  const queryClient = useQueryClient();

  return useMutation<CreateEntryResponse, Error, CreateEntryPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<CreateEntryResponse>(
        `/products/${productId}/entries`,
        payload
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      queryClient.invalidateQueries({
        queryKey: entryKeys.myForProduct(productId),
      });
      queryClient.invalidateQueries({ queryKey: entryKeys.allMy });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });
}

export function useMyEntriesForProduct(
  productId: number | null | undefined,
  enabled = true
) {
  return useQuery<MyProductEntriesResponse>({
    queryKey: entryKeys.myForProduct(productId ?? 0),
    queryFn: async () => {
      const { data } = await api.get<MyProductEntriesResponse>(
        `/products/${productId}/entries/my`
      );
      return data;
    },
    enabled: enabled && Boolean(productId && Number.isFinite(productId)),
  });
}

export function useAllMyEntries() {
  return useQuery<AllMyEntriesResponse>({
    queryKey: entryKeys.allMy,
    queryFn: async () => {
      const { data } = await api.get<AllMyEntriesResponse>('/me/entries');
      return data;
    },
    staleTime: 15_000,
  });
}

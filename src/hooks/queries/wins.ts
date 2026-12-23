import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  ClaimWinResponse,
  ForceWinnerResponse,
  MyWinItem,
  NotifyWinnerResponse,
  RedrawResponse,
  SmsTestPayload,
  SmsTestResponse,
} from '@/types/api';
import { drawKeys } from './draw';
import { productKeys } from './products';

export const winKeys = {
  my: ['me', 'wins'] as const,
  adminWinners: ['admin', 'winners'] as const,
};

export interface NotifyWinnerArgs {
  productId: number;
  force?: boolean;
}

export interface ForceWinnerArgs {
  productId: number;
  userId: number;
}

export function useMyWins(enabled = true) {
  return useQuery<MyWinItem[]>({
    queryKey: winKeys.my,
    queryFn: async () => {
      const { data } = await api.get<MyWinItem[]>('/me/wins');
      return data;
    },
    enabled,
    staleTime: 15_000,
  });
}

export function useNotifyWinner() {
  const queryClient = useQueryClient();

  return useMutation<NotifyWinnerResponse, Error, NotifyWinnerArgs>({
    mutationFn: async ({ productId, force = false }) => {
      const { data } = await api.post<NotifyWinnerResponse>(
        `/products/${productId}/notify-winner`,
        undefined,
        force ? { params: { force: true } } : undefined
      );
      return data;
    },
    onSuccess: (_res, { productId }) => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: drawKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: winKeys.adminWinners });
      queryClient.invalidateQueries({ queryKey: winKeys.my });
    },
  });
}

export function useForceWinner() {
  const queryClient = useQueryClient();

  return useMutation<ForceWinnerResponse, Error, ForceWinnerArgs>({
    mutationFn: async ({ productId, userId }) => {
      const { data } = await api.post<ForceWinnerResponse>(
        `/products/${productId}/admin/force-winner/${userId}`
      );
      return data;
    },
    onSuccess: (_res, { productId }) => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: drawKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: winKeys.adminWinners });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useSmsTest() {
  return useMutation<SmsTestResponse, Error, SmsTestPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<SmsTestResponse>('/dev/sms-test', payload);
      return data;
    },
  });
}

export function useClaimWin() {
  const queryClient = useQueryClient();

  return useMutation<ClaimWinResponse, Error, number>({
    mutationFn: async (productId) => {
      const { data } = await api.post<ClaimWinResponse>(
        `/products/${productId}/claim`
      );
      return data;
    },
    onSuccess: (_res, productId) => {
      queryClient.invalidateQueries({ queryKey: winKeys.my });
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: ['delivery', productId] });
      queryClient.invalidateQueries({ queryKey: drawKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: winKeys.adminWinners });
    },
  });
}

export function useRedraw() {
  const queryClient = useQueryClient();

  return useMutation<RedrawResponse, Error, number>({
    mutationFn: async (productId) => {
      const { data } = await api.post<RedrawResponse>(
        `/products/${productId}/redraw`
      );
      return data;
    },
    onSuccess: (_res, productId) => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      queryClient.invalidateQueries({ queryKey: drawKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: drawKeys.verify(productId) });
      queryClient.invalidateQueries({ queryKey: winKeys.adminWinners });
      queryClient.invalidateQueries({ queryKey: winKeys.my });
    },
  });
}

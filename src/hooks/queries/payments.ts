import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ChapaInitiateResponse, PaymentOut } from '@/types/api';
import { entryKeys } from './entries';
import { productKeys } from './products';

export const paymentKeys = {
  detail: (paymentId: number) => ['payment', paymentId] as const,
};

interface UsePaymentOptions {
  enabled?: boolean;
  refetchInterval?: number | false;
}

export function usePayment(
  paymentId: number | null | undefined,
  options?: UsePaymentOptions
) {
  return useQuery<PaymentOut>({
    queryKey: paymentKeys.detail(paymentId ?? 0),
    queryFn: async () => {
      const { data } = await api.get<PaymentOut>(`/payments/${paymentId}`);
      return data;
    },
    enabled:
      (options?.enabled ?? true) &&
      Boolean(paymentId && Number.isFinite(paymentId)),
    refetchInterval: (query) => {
      if (options?.refetchInterval === false) return false;
      const status = query.state.data?.status;
      if (status && status !== 'pending') {
        return false;
      }
      return options?.refetchInterval ?? 2000;
    },
  });
}

export function useInitiateChapa() {
  const queryClient = useQueryClient();

  return useMutation<ChapaInitiateResponse, Error, number>({
    mutationFn: async (paymentId) => {
      const { data } = await api.post<ChapaInitiateResponse>(
        `/payments/chapa/initiate/${paymentId}`
      );
      return data;
    },
    onSuccess: (_res, paymentId) => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.detail(paymentId) });
    },
  });
}

export function useMockConfirm() {
  const queryClient = useQueryClient();

  return useMutation<PaymentOut, Error, number>({
    mutationFn: async (paymentId) => {
      if (!import.meta.env.DEV) {
        throw new Error('Mock payment confirmation is disabled in production.');
      }
      const { data } = await api.get<PaymentOut>(
        `/payments/mock/${paymentId}/confirm`
      );
      return data;
    },
    onSuccess: (_res, paymentId) => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.detail(paymentId) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      queryClient.invalidateQueries({ queryKey: entryKeys.allMy });
    },
  });
}

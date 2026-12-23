import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  AdminFreezeWalletResponse,
  AdminRefundsListResponse,
  AdminUnfreezeWalletResponse,
  AdminWalletAdjustResponse,
  AdminWalletDetailResponse,
  AdminWalletsListResponse,
  CancelWithRefundResponse,
  MyRefundItem,
  WalletLiabilityResponse,
  WalletResponse,
  WalletStatus,
  WalletTransactionsResponse,
} from '@/types/api';
import { productKeys } from './products';

export const walletKeys = {
  mine: ['wallet'] as const,
  transactions: (limit: number, offset: number) =>
    ['wallet', 'transactions', limit, offset] as const,
  myRefunds: ['me', 'refunds'] as const,
  adminList: (params?: { status?: WalletStatus | ''; page?: number; page_size?: number }) =>
    ['admin', 'wallets', params ?? {}] as const,
  adminDetail: (userId: number) => ['admin', 'wallet', userId] as const,
  adminRefunds: (params?: {
    product_id?: number;
    user_id?: number;
    page?: number;
    page_size?: number;
  }) => ['admin', 'refunds', params ?? {}] as const,
  liability: ['admin', 'wallet-liability'] as const,
};

export function useWallet(enabled = true) {
  return useQuery<WalletResponse>({
    queryKey: walletKeys.mine,
    queryFn: async () => {
      const { data } = await api.get<WalletResponse>('/wallet');
      return data;
    },
    enabled,
    staleTime: 15_000,
  });
}

export function useWalletTransactions(limit = 50, offset = 0, enabled = true) {
  return useQuery<WalletTransactionsResponse>({
    queryKey: walletKeys.transactions(limit, offset),
    queryFn: async () => {
      const { data } = await api.get<WalletTransactionsResponse>(
        '/wallet/transactions',
        { params: { limit, offset } }
      );
      return data;
    },
    enabled,
    staleTime: 15_000,
  });
}

export function useInfiniteWalletTransactions(limit = 20, enabled = true) {
  return useInfiniteQuery<WalletTransactionsResponse>({
    queryKey: ['wallet', 'transactions', 'infinite', limit] as const,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const offset = Number(pageParam) || 0;
      const { data } = await api.get<WalletTransactionsResponse>(
        '/wallet/transactions',
        { params: { limit, offset } }
      );
      return data;
    },
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + p.items.length, 0);
      if (lastPage.items.length < limit || loaded >= lastPage.total) {
        return undefined;
      }
      return loaded;
    },
    enabled,
    staleTime: 15_000,
  });
}

export function useMyRefunds(enabled = true) {
  return useQuery<MyRefundItem[]>({
    queryKey: walletKeys.myRefunds,
    queryFn: async () => {
      const { data } = await api.get<MyRefundItem[]>('/me/refunds');
      return data;
    },
    enabled,
    staleTime: 15_000,
  });
}

export function useCancelWithRefund(productId: number) {
  const queryClient = useQueryClient();

  return useMutation<CancelWithRefundResponse, Error, void>({
    mutationFn: async () => {
      const { data } = await api.post<CancelWithRefundResponse>(
        `/products/${productId}/cancel-with-refund`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      queryClient.invalidateQueries({ queryKey: walletKeys.mine });
      queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] });
      queryClient.invalidateQueries({ queryKey: walletKeys.liability });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useAdminWallets(params?: {
  status?: WalletStatus | '';
  page?: number;
  page_size?: number;
}) {
  return useQuery<AdminWalletsListResponse>({
    queryKey: walletKeys.adminList(params),
    queryFn: async () => {
      const clean: Record<string, string | number> = {
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 20,
      };
      if (params?.status) clean.status = params.status;
      const { data } = await api.get<AdminWalletsListResponse>('/admin/wallets', {
        params: clean,
      });
      return data;
    },
    staleTime: 15_000,
  });
}

export function useAdminWalletDetail(userId: number | null | undefined) {
  return useQuery<AdminWalletDetailResponse>({
    queryKey: walletKeys.adminDetail(userId ?? 0),
    queryFn: async () => {
      const { data } = await api.get<AdminWalletDetailResponse>(
        `/admin/wallets/${userId}`
      );
      return data;
    },
    enabled: Boolean(userId && Number.isFinite(userId)),
    staleTime: 10_000,
  });
}

export function useFreezeWallet(userId: number) {
  const queryClient = useQueryClient();

  return useMutation<AdminFreezeWalletResponse, Error, { reason: string }>({
    mutationFn: async (payload) => {
      const { data } = await api.post<AdminFreezeWalletResponse>(
        `/admin/wallets/${userId}/freeze`,
        payload
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.adminDetail(userId) });
      queryClient.invalidateQueries({ queryKey: ['admin', 'wallets'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useUnfreezeWallet(userId: number) {
  const queryClient = useQueryClient();

  return useMutation<AdminUnfreezeWalletResponse, Error, void>({
    mutationFn: async () => {
      const { data } = await api.post<AdminUnfreezeWalletResponse>(
        `/admin/wallets/${userId}/unfreeze`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.adminDetail(userId) });
      queryClient.invalidateQueries({ queryKey: ['admin', 'wallets'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useCreditWallet(userId: number) {
  const queryClient = useQueryClient();

  return useMutation<
    AdminWalletAdjustResponse,
    Error,
    { amount: number; reason: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await api.post<AdminWalletAdjustResponse>(
        `/admin/wallets/${userId}/credit`,
        payload
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.adminDetail(userId) });
      queryClient.invalidateQueries({ queryKey: ['admin', 'wallets'] });
      queryClient.invalidateQueries({ queryKey: walletKeys.liability });
      queryClient.invalidateQueries({ queryKey: walletKeys.mine });
    },
  });
}

export function useDebitWallet(userId: number) {
  const queryClient = useQueryClient();

  return useMutation<
    AdminWalletAdjustResponse,
    Error,
    { amount: number; reason: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await api.post<AdminWalletAdjustResponse>(
        `/admin/wallets/${userId}/debit`,
        payload
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.adminDetail(userId) });
      queryClient.invalidateQueries({ queryKey: ['admin', 'wallets'] });
      queryClient.invalidateQueries({ queryKey: walletKeys.liability });
      queryClient.invalidateQueries({ queryKey: walletKeys.mine });
    },
  });
}

export function useAdminRefunds(params?: {
  product_id?: number;
  user_id?: number;
  page?: number;
  page_size?: number;
}) {
  return useQuery<AdminRefundsListResponse>({
    queryKey: walletKeys.adminRefunds(params),
    queryFn: async () => {
      const clean: Record<string, number> = {
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 25,
      };
      if (params?.product_id) clean.product_id = params.product_id;
      if (params?.user_id) clean.user_id = params.user_id;
      const { data } = await api.get<AdminRefundsListResponse>('/admin/refunds', {
        params: clean,
      });
      return data;
    },
    staleTime: 15_000,
  });
}

export function useWalletLiability(enabled = true) {
  return useQuery<WalletLiabilityResponse>({
    queryKey: walletKeys.liability,
    queryFn: async () => {
      const { data } = await api.get<WalletLiabilityResponse>(
        '/admin/wallet-liability'
      );
      return data;
    },
    enabled,
    staleTime: 30_000,
  });
}

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  DrawRule,
  PlatformStatsResponse,
  RecentWinnersResponse,
  VerifyAlgorithmResponse,
  VerifyPublicResponse,
  VerifyRecentResponse,
} from '@/types/api';

export const publicKeys = {
  stats: ['public', 'stats'] as const,
  recentWinners: (limit: number) => ['public', 'winners', 'recent', limit] as const,
  verifyRecent: (limit: number) => ['verify', 'recent', limit] as const,
  verifyProduct: (productId: number) => ['verify', 'product', productId] as const,
  verifyAlgorithm: (rule: DrawRule) => ['verify', 'algorithm', rule] as const,
};

export function usePlatformStats() {
  return useQuery<PlatformStatsResponse>({
    queryKey: publicKeys.stats,
    queryFn: async () => {
      const { data } = await api.get<PlatformStatsResponse>('/stats');
      return data;
    },
    staleTime: 60_000,
  });
}

export function useRecentWinners(limit = 12) {
  return useQuery<RecentWinnersResponse>({
    queryKey: publicKeys.recentWinners(limit),
    queryFn: async () => {
      const { data } = await api.get<RecentWinnersResponse>('/winners/recent', {
        params: { limit },
      });
      return data;
    },
    staleTime: 60_000,
  });
}

export function useVerifyRecent(limit = 20) {
  return useQuery<VerifyRecentResponse>({
    queryKey: publicKeys.verifyRecent(limit),
    queryFn: async () => {
      const { data } = await api.get<VerifyRecentResponse>('/verify/recent', {
        params: { limit },
      });
      return data;
    },
    staleTime: 30_000,
  });
}

export function useVerifyPublic(productId: number | null | undefined) {
  return useQuery<VerifyPublicResponse>({
    queryKey: publicKeys.verifyProduct(productId ?? 0),
    queryFn: async () => {
      const { data } = await api.get<VerifyPublicResponse>(`/verify/${productId}`);
      return data;
    },
    enabled: Boolean(productId && Number.isFinite(productId)),
    staleTime: 30_000,
    retry: (failureCount, error: unknown) => {
      const status = (error as { status?: number })?.status;
      if (status === 404) return false;
      return failureCount < 1;
    },
  });
}

export function useVerifyAlgorithm(rule: DrawRule | null | undefined) {
  return useQuery<VerifyAlgorithmResponse>({
    queryKey: publicKeys.verifyAlgorithm(rule ?? 'random'),
    queryFn: async () => {
      const { data } = await api.get<VerifyAlgorithmResponse>(
        `/verify/algorithm/${rule}`
      );
      return data;
    },
    enabled: Boolean(rule),
    staleTime: 10 * 60_000,
  });
}

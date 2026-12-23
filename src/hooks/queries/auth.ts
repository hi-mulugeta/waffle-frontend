import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import type {
  OtpRequestPayload,
  OtpRequestResponse,
  OtpVerifyPayload,
  OtpVerifyResponse,
  UpdateMePayload,
  User,
} from '@/types/api';

export const authKeys = {
  me: ['me'] as const,
};

export function useMe(enabled = true) {
  const token = useAuthStore((s) => s.token);
  const setUser = useAuthStore((s) => s.setUser);

  const query = useQuery<User>({
    queryKey: authKeys.me,
    queryFn: async () => {
      const { data } = await api.get<User>('/auth/me');
      return data;
    },
    enabled: enabled && Boolean(token),
    staleTime: 60_000,
    retry: (failureCount, error: unknown) => {
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403) return false;
      return failureCount < 2;
    },
  });

  useEffect(() => {
    if (query.data) {
      setUser(query.data);
    }
  }, [query.data, setUser]);

  return query;
}

export function useRequestOtp() {
  return useMutation<OtpRequestResponse, Error, OtpRequestPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<OtpRequestResponse>(
        '/auth/otp/request',
        payload
      );
      return data;
    },
  });
}

export function useVerifyOtp() {
  const login = useAuthStore((s) => s.login);
  const queryClient = useQueryClient();

  return useMutation<OtpVerifyResponse, Error, OtpVerifyPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<OtpVerifyResponse>(
        '/auth/otp/verify',
        payload
      );
      return data;
    },
    onSuccess: (data) => {
      login(data.access_token, data.user);
      queryClient.setQueryData(authKeys.me, data.user);
    },
  });
}

export function useUpdateMe() {
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();

  return useMutation<User, Error, UpdateMePayload>({
    mutationFn: async (payload) => {
      const { data } = await api.patch<User>('/auth/me', payload);
      return data;
    },
    onSuccess: (user) => {
      setUser(user);
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

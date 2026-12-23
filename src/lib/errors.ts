import type { AxiosError } from 'axios';
import type { ApiErrorBody, NormalizedError } from '@/types/api';

export function normalizeError(err: unknown): NormalizedError {
  if (isNormalizedError(err)) {
    return err;
  }

  const axiosErr = err as AxiosError<ApiErrorBody | { detail?: string }>;
  const status = axiosErr?.response?.status;
  const data = axiosErr?.response?.data;

  if (data && typeof data === 'object' && 'error' in data && data.error) {
    return {
      code: data.error.code || `HTTP_${status ?? 'ERROR'}`,
      message: data.error.message || 'Something went wrong',
      details: data.error.details ?? null,
      status,
    };
  }

  if (status === 429) {
    return {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a moment.',
      details: null,
      status,
    };
  }

  if (status === 401) {
    return {
      code: 'UNAUTHORIZED',
      message: 'Please sign in again.',
      details: null,
      status,
    };
  }

  if (axiosErr?.message === 'Network Error' || !axiosErr?.response) {
    if (err instanceof Error && !('isAxiosError' in err)) {
      return {
        code: 'UNKNOWN_ERROR',
        message: err.message,
        details: null,
      };
    }
    return {
      code: 'NETWORK_ERROR',
      message: 'Network error. Check your connection.',
      details: null,
      status,
    };
  }

  return {
    code: `HTTP_${status ?? 'ERROR'}`,
    message: axiosErr.message || 'Something went wrong',
    details: null,
    status,
  };
}

export function isNormalizedError(val: unknown): val is NormalizedError {
  return (
    typeof val === 'object' &&
    val !== null &&
    'code' in val &&
    'message' in val &&
    'details' in val &&
    typeof (val as NormalizedError).code === 'string' &&
    typeof (val as NormalizedError).message === 'string'
  );
}

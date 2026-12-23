import axios from 'axios';
import { normalizeError } from './errors';
import { useAuthStore } from '@/stores/auth';

const baseURL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ||
  'http://127.0.0.1:8000';

export const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token =
    useAuthStore.getState().token || localStorage.getItem('waffle_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeError(error);

    if (normalized.status === 401) {
      const requestUrl: string = error?.config?.url ?? '';
      const hadToken = Boolean(
        useAuthStore.getState().token || localStorage.getItem('waffle_token')
      );
      const isAuthEndpoint =
        requestUrl.includes('/auth/otp/request') ||
        requestUrl.includes('/auth/otp/verify');

      // Only clear session & redirect if the user actually had a token that expired.
      // Never kick anonymous visitors off public browse routes (e.g. /products/:id).
      if (hadToken && !isAuthEndpoint) {
        useAuthStore.getState().logout();
        if (
          typeof window !== 'undefined' &&
          !window.location.pathname.startsWith('/login') &&
          !window.location.pathname.includes('/verify')
        ) {
          window.location.assign('/login');
        }
      }
    }

    return Promise.reject(normalized);
  }
);

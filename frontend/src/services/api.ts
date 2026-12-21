import axios from 'axios';
import { useAuthStore } from '@/store/authStore';

const SERVER_URL_STORAGE_KEY = 'smartcampus_server_url';

export const getServerUrl = (): string => {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(SERVER_URL_STORAGE_KEY) || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
};

export const setServerUrl = (url: string): void => {
  if (typeof window === 'undefined') return;
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    localStorage.setItem(SERVER_URL_STORAGE_KEY, cleaned);
  } else {
    localStorage.removeItem(SERVER_URL_STORAGE_KEY);
  }
};

export const getApiUrl = (): string => {
  const override = getServerUrl();
  if (override) {
    return override.endsWith('/api/v1') ? override : `${override}/api/v1`;
  }
  const envUrl = import.meta.env.VITE_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');
  if (
    typeof window !== 'undefined' &&
    /^https?:$/i.test(window.location.protocol) &&
    window.location.hostname
  ) {
    return `${window.location.protocol}//${window.location.hostname}:5000/api/v1`;
  }
  return 'http://localhost:5000/api/v1';
};

export const getSocketUrl = (): string => {
  const override = getServerUrl();
  if (override) {
    return override.replace(/\/api\/v1\/?$/, '');
  }
  const envSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim();
  if (envSocketUrl) return envSocketUrl.replace(/\/+$/, '');
  const apiUrl = getApiUrl();
  if (/^https?:\/\//i.test(apiUrl)) {
    return apiUrl.replace(/\/api\/v1\/?$/, '');
  }
  return '';
};

export const API_URL = getApiUrl();

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthRequest =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh-token');
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthRequest) {
      originalRequest._retry = true;
      const refreshToken = useAuthStore.getState().refreshToken;
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh-token`, { refreshToken });
          useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(originalRequest);
        } catch {
          useAuthStore.getState().logout();
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

import axios, { AxiosError, AxiosRequestConfig } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const tokenStore = {
  get access() {
    return localStorage.getItem('lifecare-access');
  },
  get refresh() {
    return localStorage.getItem('lifecare-refresh');
  },
  set(access: string, refresh: string) {
    localStorage.setItem('lifecare-access', access);
    localStorage.setItem('lifecare-refresh', refresh);
  },
  clear() {
    localStorage.removeItem('lifecare-access');
    localStorage.removeItem('lifecare-refresh');
  },
};

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = tokenStore.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// --- refresh-token flow with request queueing ---
let isRefreshing = false;
let queue: { resolve: (v?: unknown) => void; reject: (e: unknown) => void; config: AxiosRequestConfig }[] = [];

function processQueue(error: unknown, token: string | null) {
  queue.forEach((p) => {
    if (error) p.reject(error);
    else {
      if (token && p.config.headers) p.config.headers.Authorization = `Bearer ${token}`;
      p.resolve(api(p.config));
    }
  });
  queue = [];
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;

    if (status === 401 && !original._retry && tokenStore.refresh && !original.url?.includes('/auth/')) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => queue.push({ resolve, reject, config: original }));
      }
      original._retry = true;
      isRefreshing = true;
      try {
        const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken: tokenStore.refresh });
        const { accessToken, refreshToken } = data.data;
        tokenStore.set(accessToken, refreshToken);
        processQueue(null, accessToken);
        if (original.headers) original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (err) {
        processQueue(err, null);
        tokenStore.clear();
        window.location.href = '/login';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  },
);

export function apiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return (err.response?.data as { message?: string })?.message || err.message;
  }
  return 'Something went wrong';
}

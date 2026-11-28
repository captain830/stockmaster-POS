import axios from 'axios';
import { useAuthStore } from '../store/authStore.js';

// Production: use env var; Development: fall back to /api (proxy handles it)
const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ... keep the rest of the file exactly as is

let refreshing = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      !original._retry &&
      !original.url.includes("/auth/refresh") &&
      !original.url.includes("/auth/login")
    ) {
      const refreshToken = useAuthStore.getState().refreshToken;
      if (!refreshToken) {
        useAuthStore.getState().clear();
        if (window.location.pathname !== "/login") window.location.href = "/login";
        return Promise.reject(error);
      }

      original._retry = true;
      try {
        refreshing =
          refreshing ||
          axios.post("/api/auth/refresh", { refreshToken }).then((r) => r.data);
        const data = await refreshing;
        refreshing = null;

        useAuthStore.getState().setTokens({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });

        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (e) {
        refreshing = null;
        useAuthStore.getState().clear();
        if (window.location.pathname !== "/login") window.location.href = "/login";
        return Promise.reject(e);
      }
    }

    return Promise.reject(error);
  }
);

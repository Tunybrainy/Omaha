import axios from 'axios';
import { env } from './env';
import { normalizeApiError } from './errors';
import { adminPb, isAdminLocation, pb } from './pocketbase';

export const http = axios.create({
  baseURL: `${env.pocketBaseUrl}/api`,
  timeout: 20000,
  headers: { Accept: 'application/json' },
});

function activeAuthStore() {
  return isAdminLocation() ? adminPb.authStore : pb.authStore;
}

http.interceptors.request.use((config) => {
  const token = activeAuthStore().token;
  if (token) {
    config.headers.Authorization = token;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);
    const store = activeAuthStore();
    if (normalized.status === 401 && store.isValid) {
      store.clear();
    }
    return Promise.reject(normalized);
  },
);

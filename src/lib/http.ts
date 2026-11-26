import axios from 'axios';
import { env } from './env';
import { normalizeApiError } from './errors';
import { pb } from './pocketbase';

export const http = axios.create({
  baseURL: `${env.pocketBaseUrl}/api`,
  timeout: 20000,
  headers: { Accept: 'application/json' },
});

http.interceptors.request.use((config) => {
  const token = pb.authStore.token;
  if (token) {
    config.headers.Authorization = token;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);
    if (normalized.status === 401 && pb.authStore.isValid) {
      pb.authStore.clear();
    }
    return Promise.reject(normalized);
  },
);

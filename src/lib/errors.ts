import { isAxiosError } from 'axios';

export interface ApiErrorShape {
  code: string;
  message: string;
  fields?: Record<string, string>;
  status?: number;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly fields?: Record<string, string>;

  constructor({ message, code, status, fields }: ApiErrorShape) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

const FRIENDLY_FALLBACK = 'Something went wrong. Please try again.';

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as
      | { message?: string; code?: string; data?: Record<string, { message?: string }> }
      | undefined;

    const fields: Record<string, string> = {};
    if (data?.data && typeof data.data === 'object') {
      for (const [key, value] of Object.entries(data.data)) {
        if (value?.message) fields[key] = value.message;
      }
    }

    const message =
      data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'The request timed out. Please try again.'
        : error.code === 'ERR_NETWORK'
          ? 'We cannot reach the store right now. Please check your connection.'
          : FRIENDLY_FALLBACK);

    return new ApiError({
      message,
      code: data?.code || error.code || 'request_failed',
      status,
      fields: Object.keys(fields).length ? fields : undefined,
    });
  }

  if (error instanceof Error && error.message) {
    return new ApiError({ message: error.message, code: 'unexpected_error' });
  }

  return new ApiError({ message: FRIENDLY_FALLBACK, code: 'unexpected_error' });
}

export function errorMessage(error: unknown, fallback = FRIENDLY_FALLBACK): string {
  return normalizeApiError(error).message || fallback;
}

const rawBase = import.meta.env.VITE_POCKETBASE_URL?.trim() || 'http://127.0.0.1:8090';

export const env = {
  pocketBaseUrl: rawBase.replace(/\/+$/, ''),
  paystackPublicKey: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY?.trim() ?? '',
  paystackCallbackUrl: import.meta.env.VITE_PAYSTACK_CALLBACK_URL?.trim() ?? '',
  appOrigin: window.location.origin,
  isDev: import.meta.env.DEV,
} as const;

/** Absolute PocketBase origin, used by the PocketBase SDK for file URLs. */
export function pocketBaseAbsoluteUrl(): string {
  if (/^https?:\/\//i.test(env.pocketBaseUrl)) return env.pocketBaseUrl;
  return `${window.location.origin}${env.pocketBaseUrl}`;
}

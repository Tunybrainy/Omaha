import PocketBase, { BaseAuthStore, LocalAuthStore } from 'pocketbase';
import { pocketBaseAbsoluteUrl } from './env';

/**
 * PocketBase SDK instances. The storefront keeps its session under the default
 * key (`pocketbase_auth`); the admin dashboard keeps a second, independent
 * session under `pocketbase_admin_auth` so a customer and an admin can stay
 * signed in at the same time in the same browser.
 */
export const pb = new PocketBase(pocketBaseAbsoluteUrl());

/** Admin-only session, isolated from the customer session. */
export const adminPb = new PocketBase(pocketBaseAbsoluteUrl(), new LocalAuthStore('pocketbase_admin_auth'));

/**
 * Memory-only client used to authenticate before we know the account's role.
 * It never writes to localStorage, so a failed or cross-role sign-in cannot
 * clobber the other session.
 */
export const authClient = new PocketBase(pocketBaseAbsoluteUrl(), new BaseAuthStore());

pb.autoCancellation(false);
adminPb.autoCancellation(false);
authClient.autoCancellation(false);

/** True when the current URL belongs to the admin dashboard. */
export function isAdminLocation(pathname: string = window.location.pathname): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function fileUrl(record: { id: string; collectionId: string; collectionName: string }, filename: string, thumb?: string) {
  if (!filename) return '';
  return pb.files.getURL(record, filename, thumb ? { thumb } : undefined);
}

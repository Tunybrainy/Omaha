import PocketBase from 'pocketbase';
import { pocketBaseAbsoluteUrl } from './env';

/**
 * PocketBase SDK instance. Used for auth state, file URLs and realtime-free
 * helpers; CRUD goes through the axios service layer.
 */
export const pb = new PocketBase(pocketBaseAbsoluteUrl());

pb.autoCancellation(false);

export function fileUrl(record: { id: string; collectionId: string; collectionName: string }, filename: string, thumb?: string) {
  if (!filename) return '';
  return pb.files.getURL(record, filename, thumb ? { thumb } : undefined);
}

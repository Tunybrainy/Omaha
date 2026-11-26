import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'omaha.recently-viewed.v1';
const LIMIT = 4;

let cache: string[] | null = null;
const listeners = new Set<() => void>();

function readStored(): string[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function write(next: string[]) {
  cache = next;
  try {
    if (next.length) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useRecentlyViewed(currentSlug?: string) {
  const slugs = useSyncExternalStore(subscribe, readStored, () => []);

  useEffect(() => {
    if (!currentSlug) return;
    const next = [currentSlug, ...readStored().filter((slug) => slug !== currentSlug)].slice(0, LIMIT);
    write(next);
  }, [currentSlug]);

  const clear = () => write([]);

  return { slugs: slugs.filter((slug) => slug !== currentSlug), clear };
}

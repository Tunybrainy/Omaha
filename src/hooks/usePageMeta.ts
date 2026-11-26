import { useEffect } from 'react';
import { brand } from '@/config/brand';

interface MetaOptions {
  title?: string;
  description?: string;
  image?: string;
  canonicalPath?: string;
  type?: 'website' | 'product' | 'article';
}

function setMeta(attribute: 'name' | 'property', key: string, value: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', value);
}

export function usePageMeta({ title, description, image, canonicalPath, type = 'website' }: MetaOptions) {
  useEffect(() => {
    const pageTitle = title ? `${title} — ${brand.name}` : `${brand.name} — ${brand.tagline}`;
    const pageDescription = description || brand.description;
    document.title = pageTitle;
    setMeta('name', 'description', pageDescription);
    setMeta('property', 'og:title', pageTitle);
    setMeta('property', 'og:description', pageDescription);
    setMeta('property', 'og:type', type);
    if (image) setMeta('property', 'og:image', new URL(image, window.location.origin).toString());

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const href = new URL(canonicalPath || window.location.pathname, window.location.origin).toString();
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = href;
  }, [title, description, image, canonicalPath, type]);
}

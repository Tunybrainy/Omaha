import { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import type { Product } from '@/types/models';
import { productImageUrl } from '@/lib/images';
import { cn } from '@/lib/utils';

export function ProductGallery({ product }: { product: Product }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const images = (product.images?.length ? product.images : ['']).map((_, index) =>
    productImageUrl(product, index, '960x1280'),
  );
  const main = images[active] || '';

  return (
    <div>
      <div className="relative aspect-[3/4] overflow-hidden bg-line/30">
        {main ? (
          <>
            <img
              src={main}
              alt={`${product.name} — view ${active + 1}`}
              className="h-full w-full object-cover"
              width={960}
              height={1280}
              fetchPriority="high"
            />
            <button
              type="button"
              onClick={() => setZoomed(true)}
              className="absolute bottom-4 right-4 flex size-10 items-center justify-center bg-paper/90 text-ink transition-colors hover:bg-paper"
              aria-label="Expand image"
            >
              <ZoomIn className="size-4" strokeWidth={1.5} />
            </button>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.2em] text-muted">
            Image coming soon
          </div>
        )}
      </div>

      {images.length > 1 ? (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1" role="tablist" aria-label="Product images">
          {images.map((image, index) => (
            <button
              key={image || index}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={`View image ${index + 1}`}
              onClick={() => setActive(index)}
              className={cn(
                'relative aspect-[3/4] w-20 shrink-0 overflow-hidden border bg-line/30 transition-colors',
                index === active ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}

      {zoomed && main ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded product image"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute right-5 top-5 flex size-11 items-center justify-center text-bone"
            aria-label="Close expanded image"
          >
            <X className="size-6" strokeWidth={1.2} />
          </button>
          <img src={main} alt={product.name} className="max-h-full max-w-full object-contain" />
        </div>
      ) : null}
    </div>
  );
}

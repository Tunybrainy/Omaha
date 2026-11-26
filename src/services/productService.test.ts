import { describe, expect, it } from 'vitest';
import { buildProductFilter } from './productService';

describe('product filtering', () => {
  it('only shows published products by default', () => {
    const filter = buildProductFilter({});
    expect(filter).toBe('published = true');
  });

  it('adds category and stock filters', () => {
    const filter = buildProductFilter({ category: 'cat123', inStockOnly: true });
    expect(filter).toContain('category = "cat123"');
    expect(filter).toContain('stock > 0');
  });

  it('builds OR clauses for multiple colours', () => {
    const filter = buildProductFilter({ colors: ['Noir', 'Cognac'] });
    expect(filter).toContain('colors ~ "Noir" || colors ~ "Cognac"');
  });

  it('searches name, descriptions and tags', () => {
    const filter = buildProductFilter({ search: 'tote' });
    expect(filter).toContain('name ~ "tote"');
    expect(filter).toContain('description ~ "tote"');
    expect(filter).toContain('tags ~ "tote"');
  });

  it('applies price bounds in kobo', () => {
    const filter = buildProductFilter({ minPrice: 100000, maxPrice: 250000 });
    expect(filter).toContain('price >= 100000');
    expect(filter).toContain('price <= 250000');
  });

  it('escapes quotes in user input', () => {
    const filter = buildProductFilter({ search: 'say "hello"' });
    expect(filter).toContain('say \\"hello\\"');
  });

  it('supports featured and best-seller queries', () => {
    const filter = buildProductFilter({ featured: true, bestSeller: true });
    expect(filter).toContain('featured = true');
    expect(filter).toContain('best_seller = true');
  });
});

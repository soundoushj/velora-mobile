import type { Family, FilterState, Product, SortKey } from '../types';
import { FAMILY_ORDER } from '../types';

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  gender: 'All',
  families: [],
  bestsellerOnly: false,
  inStockOnly: false,
  minPrice: null,
  maxPrice: null,
  sort: 'featured',
};

/** Only offer filter families that actually have products (same as the website). */
export const familiesOf = (products: Product[]): Family[] =>
  FAMILY_ORDER.filter((f) => products.some((p) => p.family === f));

const haystack = (p: Product): string =>
  [
    p.brand || 'Velora', p.name, p.familyLabel, p.gender, `for ${p.gender}`, p.family, p.description, p.smellsLike,
    ...p.notes.top, ...p.notes.heart, ...p.notes.base,
  ].join(' ').toLowerCase();

/** Every typed word must appear somewhere (name, brand, notes, family...). Same behaviour as the website search. */
export function matchesQuery(p: Product, q: string): boolean {
  const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const h = haystack(p);
  return terms.every((t) => h.includes(t));
}

const SORTERS: Record<SortKey, (a: Product, b: Product) => number> = {
  featured: (a, b) => a.position - b.position,
  'price-asc': (a, b) => a.price - b.price || a.position - b.position,
  'price-desc': (a, b) => b.price - a.price || a.position - b.position,
  name: (a, b) => a.name.localeCompare(b.name),
};

export function applyFilters(products: Product[], f: FilterState): Product[] {
  return products
    .filter((p) =>
      (f.gender === 'All' || p.gender === f.gender)
      && (!f.families.length || f.families.includes(p.family))
      && (!f.bestsellerOnly || p.bestseller)
      && (!f.inStockOnly || p.stock > 0)
      && (f.minPrice === null || p.price >= f.minPrice)
      && (f.maxPrice === null || p.price <= f.maxPrice)
      && matchesQuery(p, f.query))
    .sort(SORTERS[f.sort]);
}

/** Number of active "refinements" (used for the badge on the Filters button). Query and gender are shown elsewhere. */
export function activeFilterCount(f: FilterState, opts: { genderLocked?: boolean } = {}): number {
  return (
    f.families.length
    + (f.bestsellerOnly ? 1 : 0)
    + (f.inStockOnly ? 1 : 0)
    + (f.minPrice !== null || f.maxPrice !== null ? 1 : 0)
    + (f.sort !== 'featured' ? 1 : 0)
    + (!opts.genderLocked && f.gender !== 'All' ? 1 : 0)
  );
}

export const SORT_LABELS: Record<SortKey, string> = {
  featured: 'Featured',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
  name: 'Name: A to Z',
};

/** Parses what the person typed in a price box. "" -> null, "15 000" -> 15000, invalid -> undefined. */
export function parsePriceInput(raw: string): number | null | undefined {
  const t = raw.replace(/[\s,]/g, '');
  if (t === '') return null;
  if (!/^\d{1,8}$/.test(t)) return undefined;
  return parseInt(t, 10);
}

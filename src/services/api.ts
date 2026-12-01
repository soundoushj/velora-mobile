// Thin, typed client for the Velora REST API (same contract as frontend/src/services/api.js).
// The mobile app never talks to the database and never holds a token: customers are guests, and the
// administrator routes are neither used nor reachable from here.
import { API_URL, REQUEST_TIMEOUT_MS } from '../constants/config';
import type { CheckoutCustomer, FieldError, Gender, Family, OrderView, Product, ProductDTO, SortKey } from '../types';

export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'invalid-response';

export class ApiError extends Error {
  status: number;
  errors: FieldError[];
  kind: ApiErrorKind;
  /** Machine-readable reason sent by the backend (for example "ORDER_NOT_FOUND"), or one the app adds itself. */
  code?: string;
  constructor(kind: ApiErrorKind, status: number, message: string, errors: FieldError[] = [], code?: string) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
  /** True when we do not know whether the server processed the request (offline, or the answer never arrived). */
  get isUncertain() { return this.kind === 'network' || this.kind === 'timeout'; }
}

const MSG_NETWORK = 'We could not reach the Velora server. Please check your connection and try again.';
const MSG_TIMEOUT = 'The Velora server took too long to answer. Please try again.';

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export async function request<T>(path: string, { method = 'GET', body, signal, timeoutMs = REQUEST_TIMEOUT_MS }: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) throw new ApiError('timeout', 0, MSG_TIMEOUT);
    if (signal?.aborted) throw err; // cancelled by the caller (screen closed): not an error to show
    throw new ApiError('network', 0, MSG_NETWORK);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }

  let data: unknown = null;
  try { data = await res.json(); } catch { /* empty or non-JSON body */ }
  const payload = (data && typeof data === 'object' ? data : {}) as { message?: string; errors?: FieldError[]; code?: string };

  if (!res.ok) {
    const message = res.status === 429
      ? 'Too many requests. Please wait a few minutes and try again.'
      : res.status >= 500
        ? 'The Velora server had a problem. Please try again in a moment.'
        : payload.message || `Something went wrong (error ${res.status}).`;
    throw new ApiError('http', res.status, message, Array.isArray(payload.errors) ? payload.errors : [], typeof payload.code === 'string' ? payload.code : undefined);
  }
  if (data === null || typeof data !== 'object') throw new ApiError('invalid-response', res.status, 'The Velora server sent an unexpected answer.');
  return data as T;
}

// ------------------------------------------------------------------ products

/** Defensive adapter: API document -> UI product. `id` stays the original Velora id (the slug). */
export function normalizeProduct(p: ProductDTO, position: number): Product {
  return {
    id: p.slug,
    mongoId: p._id,
    brand: p.brand || 'Velora',
    name: p.name,
    gender: p.gender,
    family: p.family,
    familyLabel: p.familyLabel || p.family,
    type: p.category || 'Fragrance',
    price: Number(p.price) || 0,
    size: p.size || '100 ml',
    bestseller: Boolean(p.bestseller),
    featured: Boolean(p.featured),
    description: p.description || '',
    smellsLike: p.smellsLike || '',
    notes: { top: p.notes?.top ?? [], heart: p.notes?.heart ?? [], base: p.notes?.base ?? [] },
    imageUrl: p.imageUrl || '',
    stock: Number.isFinite(p.stock) ? Number(p.stock) : 0,
    position,
  };
}

const isProductDTO = (p: unknown): p is ProductDTO =>
  !!p && typeof p === 'object' && typeof (p as ProductDTO).slug === 'string' && typeof (p as ProductDTO).name === 'string'
  && typeof (p as ProductDTO).price === 'number';

/** Every filter GET /api/products supports (backend/middleware/validators.js → productListRules). */
export interface ProductQuery {
  search?: string;
  gender?: Gender;
  family?: Family;
  category?: string;
  bestseller?: boolean;
  featured?: boolean;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortKey | 'newest';
  page?: number;
  limit?: number;
}

export function buildProductQuery(q: ProductQuery): string {
  const params: string[] = [];
  const add = (k: string, v: string | number | boolean | undefined) => {
    if (v !== undefined && v !== '') params.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  };
  add('search', q.search?.trim());
  add('gender', q.gender);
  add('family', q.family);
  add('category', q.category);
  add('bestseller', q.bestseller);
  add('featured', q.featured);
  add('inStock', q.inStock);
  add('minPrice', q.minPrice);
  add('maxPrice', q.maxPrice);
  add('sort', q.sort);
  add('page', q.page);
  add('limit', q.limit);
  return params.length ? `?${params.join('&')}` : '';
}

interface ProductListResponse { success: boolean; total: number; page: number; pages: number; data: ProductDTO[] }

export async function fetchProducts(query: ProductQuery = {}, signal?: AbortSignal) {
  const res = await request<ProductListResponse>(`/products${buildProductQuery(query)}`, { signal });
  if (!Array.isArray(res.data)) throw new ApiError('invalid-response', 200, 'The Velora server sent an unexpected answer.');
  const offset = ((res.page || 1) - 1) * (query.limit ?? 20);
  return {
    products: res.data.filter(isProductDTO).map((p, i) => normalizeProduct(p, offset + i)),
    total: res.total, page: res.page, pages: res.pages,
  };
}

/** Fetches the whole catalogue in the backend's own order (the API is paginated, so the pages are followed). */
export async function fetchAllProducts(signal?: AbortSignal): Promise<Product[]> {
  const first = await fetchProducts({ limit: 100, page: 1, sort: 'featured' }, signal);
  let items = first.products;
  for (let page = 2; page <= first.pages; page += 1) {
    const next = await fetchProducts({ limit: 100, page, sort: 'featured' }, signal);
    items = items.concat(next.products);
  }
  return items.map((p, i) => ({ ...p, position: i }));
}

/** :id can be the original slug ("dior-sauvage") or the MongoDB id. */
export async function fetchProduct(idOrSlug: string, signal?: AbortSignal): Promise<Product> {
  const res = await request<{ success: boolean; data: ProductDTO }>(`/products/${encodeURIComponent(idOrSlug)}`, { signal });
  if (!isProductDTO(res.data)) throw new ApiError('invalid-response', 200, 'The Velora server sent an unexpected answer.');
  return normalizeProduct(res.data, 0);
}

export async function checkHealth(signal?: AbortSignal) {
  return request<{ success: boolean; status: string; time: string }>('/health', { signal, timeoutMs: 8000 });
}

// ------------------------------------------------------------------ orders

export interface CreateOrderInput {
  customer: CheckoutCustomer;
  items: { productId: string; quantity: number }[];
  idempotencyKey: string;
}

/**
 * POST /api/orders (guest checkout). Only identification + quantity are sent: the backend looks up the real
 * prices, applies the delivery rules and returns the authoritative totals.
 * `duplicate: true` means this idempotencyKey was already used, so the ORIGINAL order is returned (never a second one).
 */
export async function createOrder(input: CreateOrderInput, signal?: AbortSignal): Promise<{ order: OrderView; duplicate: boolean }> {
  const res = await request<{ success: boolean; duplicate?: boolean; data: OrderView }>('/orders', {
    method: 'POST',
    body: { customer: input.customer, items: input.items, idempotencyKey: input.idempotencyKey },
    signal,
  });
  if (!res.data || typeof res.data.orderNumber !== 'string') throw new ApiError('invalid-response', 200, 'The Velora server sent an unexpected answer.');
  return { order: res.data, duplicate: Boolean(res.duplicate) };
}

/**
 * POST /api/orders/track — needs BOTH the order number and the phone number used at checkout.
 * This endpoint is an addition to the original backend (see docs/BACKEND-CHANGES.md and backend-patch/).
 */
export async function trackOrder(input: { orderNumber: string; phone: string }, signal?: AbortSignal): Promise<OrderView> {
  let res: { success: boolean; data: OrderView };
  try {
    res = await request<{ success: boolean; data: OrderView }>('/orders/track', { method: 'POST', body: input, signal });
  } catch (err) {
    // The tracking endpoint answers 404 + code "ORDER_NOT_FOUND" when the details do not match an order.
    // A 404 WITHOUT that code means the server has no such route at all (a backend without the tracking update).
    // These two must never be confused: the customer can fix the first one, only the shop owner can fix the second.
    if (err instanceof ApiError && err.kind === 'http' && err.status === 404 && err.code !== 'ORDER_NOT_FOUND') {
      throw new ApiError('http', 404, 'This Velora server does not support order tracking yet.', [], 'TRACKING_UNAVAILABLE');
    }
    throw err;
  }
  if (!res.data || typeof res.data.orderNumber !== 'string') throw new ApiError('invalid-response', 200, 'The Velora server sent an unexpected answer.');
  return res.data;
}

// Runtime configuration. Everything comes from environment variables (see .env.example) — nothing secret is
// ever stored in the app. Expo only inlines variables that are written literally as process.env.EXPO_PUBLIC_*.

const trimSlash = (v: string | undefined) => (v ?? '').trim().replace(/\/+$/, '');
const nonNegInt = (v: string | undefined, fallback: number) => {
  const n = parseInt(String(v ?? ''), 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

/** Velora Express API base URL (ends with /api). 10.0.2.2 is the PC as seen from the Android emulator. */
export const API_URL = trimSlash(process.env.EXPO_PUBLIC_API_URL) || 'http://10.0.2.2:5000/api';

/** Optional host for product photos that are not bundled (relative imageUrl such as /assets/perfumes/x.jpg). */
export const ASSET_BASE_URL = trimSlash(process.env.EXPO_PUBLIC_ASSET_BASE_URL);

/**
 * Delivery rules, used ONLY to show an estimate in the bag. The backend decides the real fee
 * (backend/config/index.js: DELIVERY_FEE=600, FREE_DELIVERY_THRESHOLD=20000) and the confirmation screen
 * always shows the backend's numbers.
 */
export const DELIVERY_FEE = nonNegInt(process.env.EXPO_PUBLIC_DELIVERY_FEE, 600);
export const FREE_DELIVERY_THRESHOLD = nonNegInt(process.env.EXPO_PUBLIC_FREE_DELIVERY_THRESHOLD, 20000);

/** Backend limit (services/orderService.js MAX_QTY_PER_PRODUCT) and a sensible default for "low stock". */
export const MAX_QTY_PER_PRODUCT = 10;
export const LOW_STOCK_THRESHOLD = 5;

export const REQUEST_TIMEOUT_MS = 15000;
export const CATALOGUE_CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

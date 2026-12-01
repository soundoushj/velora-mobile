import AsyncStorage from '@react-native-async-storage/async-storage';

// Same keys as the website's localStorage, so the data model stays familiar.
export const KEYS = {
  favorites: 'velora:favorites',
  bag: 'velora:bag',
  catalogue: 'velora:catalogue:v1',
  pendingCheckout: 'velora:pending-checkout',
  recentOrders: 'velora:recent-orders',
} as const;

/** Reads JSON from AsyncStorage. Anything missing, corrupt or failing the check returns `fallback`. */
export async function readJson<T>(key: string, fallback: T, isValid: (v: unknown) => v is T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try { await AsyncStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or unavailable: keep working in memory */ }
}

export async function removeKey(key: string): Promise<void> {
  try { await AsyncStorage.removeItem(key); } catch { /* ignore */ }
}

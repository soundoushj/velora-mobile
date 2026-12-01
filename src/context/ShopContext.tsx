// Catalogue + favourites + shopping bag. The same data model as the website's ShopContext, persisted with AsyncStorage.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { fetchAllProducts } from '../services/api';
import { KEYS, readJson, writeJson } from '../services/storage';
import { CATALOGUE_CACHE_MAX_AGE_MS } from '../constants/config';
import { estimateTotals, maxQtyFor } from '../utils/pricing';
import type { BagLine, Product } from '../types';

type Status = 'loading' | 'ready' | 'error';
export type ToastTone = 'success' | 'info' | 'error';
interface Toast { id: number; message: string; tone: ToastTone }
interface BagItem { product: Product; qty: number; unavailable: boolean }

interface ShopValue {
  products: Product[];
  status: Status;
  errorMessage: string;
  /** true while showing the saved copy because the server could not be reached */
  offlineCopy: boolean;
  refreshing: boolean;
  reload: () => Promise<void>;
  getProduct: (id: string) => Product | undefined;

  hydrated: boolean;
  favorites: string[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;

  bag: BagItem[];
  bagCount: number;
  bagTotals: { subtotal: number; deliveryFee: number; total: number };
  hasUnavailable: boolean;
  addToBag: (id: string, qty?: number) => boolean;
  setQty: (id: string, qty: number) => void;
  removeFromBag: (id: string) => void;
  clearBag: () => void;

  toast: Toast | null;
  toastVisible: boolean;
  notify: (message: string, tone?: ToastTone) => void;
}

const Ctx = createContext<ShopValue | null>(null);

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isBag = (v: unknown): v is BagLine[] =>
  Array.isArray(v) && v.every((l) => l && typeof l.id === 'string' && Number.isInteger(l.qty) && l.qty > 0);
const isCache = (v: unknown): v is { savedAt: number; products: Product[] } =>
  !!v && typeof v === 'object' && typeof (v as { savedAt: unknown }).savedAt === 'number' && Array.isArray((v as { products: unknown }).products);

const tap = (style: Haptics.ImpactFeedbackStyle) => { Haptics.impactAsync(style).catch(() => undefined); };

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [offlineCopy, setOfflineCopy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [lines, setLines] = useState<BagLine[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastId = useRef(0);
  const productsRef = useRef<Product[]>([]);
  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    toastId.current += 1;
    setToast({ id: toastId.current, message, tone });
    setToastVisible(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastVisible(false), 2600);
  }, []);

  // --- catalogue --------------------------------------------------------------------------------------------------
  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const fresh = await fetchAllProducts(signal);
      if (signal?.aborted) return;
      productsRef.current = fresh;
      setProducts(fresh);
      setStatus('ready');
      setOfflineCopy(false);
      setErrorMessage('');
      writeJson(KEYS.catalogue, { savedAt: Date.now(), products: fresh });
      // Forget favourites / bag lines for perfumes that no longer exist, and respect the current stock.
      const known = new Map(fresh.map((p) => [p.id, p]));
      setFavorites((f) => (f.every((id) => known.has(id)) ? f : f.filter((id) => known.has(id))));
      setLines((ls) => {
        const next = ls
          .filter((l) => known.has(l.id))
          .map((l) => {
            const cap = maxQtyFor(known.get(l.id)!.stock);
            return cap > 0 && l.qty > cap ? { ...l, qty: cap } : l;
          });
        return next.length === ls.length && next.every((l, i) => l.qty === ls[i].qty) ? ls : next;
      });
    } catch (err) {
      if (signal?.aborted) return;
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong.');
      if (productsRef.current.length > 0) { setOfflineCopy(true); setStatus('ready'); } else setStatus('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      const [fav, bagLines, cache] = await Promise.all([
        readJson<string[]>(KEYS.favorites, [], isStringArray),
        readJson<BagLine[]>(KEYS.bag, [], isBag),
        readJson<{ savedAt: number; products: Product[] } | null>(KEYS.catalogue, null, (v): v is { savedAt: number; products: Product[] } | null => v === null || isCache(v)),
      ]);
      if (controller.signal.aborted) return;
      setFavorites(fav);
      setLines(bagLines);
      if (cache && cache.products.length && Date.now() - cache.savedAt < CATALOGUE_CACHE_MAX_AGE_MS) {
        productsRef.current = cache.products; // update the ref NOW: load() below may fail before React re-renders
        setProducts(cache.products);
        setStatus('ready'); // show the saved copy instantly, then refresh from the server below
      }
      setHydrated(true);
      await load(controller.signal);
    })();
    return () => controller.abort();
  }, [load]);

  const reload = useCallback(async () => {
    setRefreshing(true);
    if (productsRef.current.length === 0) setStatus('loading');
    await load();
    setRefreshing(false);
  }, [load]);

  // --- persistence (only after the stored values were read, otherwise we would overwrite them with empty lists) ----
  useEffect(() => { if (hydrated) writeJson(KEYS.favorites, favorites); }, [favorites, hydrated]);
  useEffect(() => { if (hydrated) writeJson(KEYS.bag, lines); }, [lines, hydrated]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const getProduct = useCallback((id: string) => byId.get(id), [byId]);

  // --- favourites -------------------------------------------------------------------------------------------------
  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites]);
  const toggleFavorite = useCallback((id: string) => {
    const name = byId.get(id)?.name ?? 'Perfume';
    const adding = !favorites.includes(id);
    setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
    tap(Haptics.ImpactFeedbackStyle.Light);
    notify(adding ? `${name} saved to Favorites` : `${name} removed from Favorites`, 'info');
  }, [byId, favorites, notify]);

  // --- bag --------------------------------------------------------------------------------------------------------
  const addToBag = useCallback((id: string, qty = 1): boolean => {
    const p = byId.get(id);
    if (!p) return false;
    const cap = maxQtyFor(p.stock);
    if (cap === 0) { notify(`${p.name} is currently sold out`, 'error'); return false; }
    const current = lines.find((l) => l.id === id)?.qty ?? 0;
    if (current >= cap) { notify(`You already have the maximum (${cap}) of ${p.name}`, 'info'); return false; }
    const next = Math.min(cap, current + Math.max(1, qty));
    setLines((ls) => (ls.some((l) => l.id === id) ? ls.map((l) => (l.id === id ? { ...l, qty: next } : l)) : [...ls, { id, qty: next }]));
    tap(Haptics.ImpactFeedbackStyle.Medium);
    notify(next < current + qty ? `Added — limited to ${cap} per order` : `${p.name} added to your bag`);
    return true;
  }, [byId, lines, notify]);

  const setQty = useCallback((id: string, qty: number) => {
    const p = byId.get(id);
    const cap = p ? maxQtyFor(p.stock) : 10;
    if (qty <= 0) { setLines((ls) => ls.filter((l) => l.id !== id)); return; }
    if (qty > cap) notify(cap > 0 ? `Only ${cap} available for this order` : 'Sold out', 'info');
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, qty: Math.min(qty, Math.max(cap, 1)) } : l)));
  }, [byId, notify]);

  const removeFromBag = useCallback((id: string) => { setLines((ls) => ls.filter((l) => l.id !== id)); }, []);
  const clearBag = useCallback(() => setLines([]), []);

  const bag = useMemo<BagItem[]>(
    () => lines.flatMap((l) => {
      const product = byId.get(l.id);
      return product ? [{ product, qty: l.qty, unavailable: product.stock <= 0 }] : [];
    }),
    [lines, byId],
  );
  const bagCount = useMemo(() => bag.reduce((n, l) => n + l.qty, 0), [bag]);
  const bagTotals = useMemo(() => estimateTotals(bag.map((l) => ({ price: l.product.price, qty: l.qty }))), [bag]);
  const hasUnavailable = bag.some((l) => l.unavailable);

  const value = useMemo<ShopValue>(() => ({
    products, status, errorMessage, offlineCopy, refreshing, reload, getProduct,
    hydrated, favorites, isFavorite, toggleFavorite,
    bag, bagCount, bagTotals, hasUnavailable, addToBag, setQty, removeFromBag, clearBag,
    toast, toastVisible, notify,
  }), [products, status, errorMessage, offlineCopy, refreshing, reload, getProduct, hydrated, favorites, isFavorite, toggleFavorite,
    bag, bagCount, bagTotals, hasUnavailable, addToBag, setQty, removeFromBag, clearBag, toast, toastVisible, notify]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShop(): ShopValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useShop must be used inside <ShopProvider>');
  return v;
}

// Remembers the order NUMBERS placed on this phone (never the phone number or address), so the tracking screen can
// offer them as shortcuts. Tracking still requires the customer to type the phone number: the app does not store it.
import { KEYS, readJson, writeJson } from './storage';

export interface RecentOrder { orderNumber: string; total: number; createdAt: string }

const isList = (v: unknown): v is RecentOrder[] =>
  Array.isArray(v) && v.every((o) => o && typeof o.orderNumber === 'string' && typeof o.total === 'number' && typeof o.createdAt === 'string');

export const getRecentOrders = () => readJson<RecentOrder[]>(KEYS.recentOrders, [], isList);

export async function rememberOrder(order: RecentOrder): Promise<void> {
  const list = await getRecentOrders();
  const next = [order, ...list.filter((o) => o.orderNumber !== order.orderNumber)].slice(0, 5);
  await writeJson(KEYS.recentOrders, next);
}

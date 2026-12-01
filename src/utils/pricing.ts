import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, MAX_QTY_PER_PRODUCT } from '../constants/config';

/**
 * ESTIMATE shown before checkout. The authoritative numbers always come back from POST /api/orders
 * (the backend recalculates every price from the database and never trusts the app).
 */
export const deliveryFeeFor = (subtotal: number, hasItems = subtotal > 0): number =>
  !hasItems || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;

export const amountForFreeDelivery = (subtotal: number): number => Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

export function estimateTotals(lines: { price: number; qty: number }[]) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const deliveryFee = deliveryFeeFor(subtotal, lines.length > 0);
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}

/** Largest quantity a customer may put in the bag for one perfume (backend max 10, and never above stock). */
export const maxQtyFor = (stock: number): number => Math.max(0, Math.min(MAX_QTY_PER_PRODUCT, Math.floor(stock)));

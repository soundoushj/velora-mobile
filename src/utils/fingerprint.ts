import type { BagLine } from '../types';

/** Stable text describing WHAT is being bought (ids + quantities, order-independent). */
export const fingerprintOf = (lines: BagLine[]): string =>
  [...lines].sort((a, b) => a.id.localeCompare(b.id)).map((l) => `${l.id}:${l.qty}`).join('|');

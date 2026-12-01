// Duplicate-order protection on the phone.
//
// The backend never creates two orders for the same idempotencyKey. For that to help, a RETRY of the same checkout
// must send the SAME key. We therefore keep the key together with a fingerprint of what is being bought:
//   - same bag  (e.g. the app was closed while the request was in flight, then reopened) -> same key
//   - changed bag, a day later, or after a successful order                                -> new key
import * as Crypto from 'expo-crypto';
import { KEYS, readJson, removeKey, writeJson } from './storage';
import { fingerprintOf } from '../utils/fingerprint';
import type { BagLine } from '../types';

interface Pending { key: string; fingerprint: string; createdAt: number }

const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const isPending = (v: unknown): v is Pending =>
  !!v && typeof v === 'object' && typeof (v as Pending).key === 'string' && typeof (v as Pending).fingerprint === 'string'
  && typeof (v as Pending).createdAt === 'number';

export async function getCheckoutKey(lines: BagLine[]): Promise<string> {
  const fingerprint = fingerprintOf(lines);
  const saved = await readJson<Pending | null>(KEYS.pendingCheckout, null, (v): v is Pending | null => v === null || isPending(v));
  if (saved && saved.fingerprint === fingerprint && Date.now() - saved.createdAt < MAX_AGE_MS) return saved.key;
  const key = Crypto.randomUUID(); // 36 characters: letters, digits, hyphens -> matches the backend's key format
  await writeJson(KEYS.pendingCheckout, { key, fingerprint, createdAt: Date.now() } satisfies Pending);
  return key;
}

/** Call after the backend CONFIRMED the order. */
export const clearCheckoutKey = () => removeKey(KEYS.pendingCheckout);

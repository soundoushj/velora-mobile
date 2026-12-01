// Optional: points the app at a backend that does NOT have the tracking update (your original, unpatched backend).
//   VELORA_LEGACY_API_URL=http://localhost:5001/api npm run test:legacy
import { test } from 'node:test';
import assert from 'node:assert/strict';

const URL_ = process.env.VELORA_LEGACY_API_URL;
if (!URL_) { console.log('Skipping: set VELORA_LEGACY_API_URL to an UNPATCHED backend'); process.exit(0); }
process.env.EXPO_PUBLIC_API_URL = URL_;

test('an unpatched backend is detected as "tracking unavailable" (this used to show "order not found")', async () => {
  const { trackOrder } = await import('../src/services/api');
  await assert.rejects(trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739652583' }), (e: { code?: string; status?: number }) => e.status === 404 && e.code === 'TRACKING_UNAVAILABLE');
});

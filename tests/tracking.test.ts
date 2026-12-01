// trackOrder(): how the app interprets each answer of POST /api/orders/track (fetch is stubbed, no server needed).
import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.EXPO_PUBLIC_API_URL = 'http://test.invalid/api';

const realFetch = globalThis.fetch;
let sent: { url: string; init?: RequestInit } | null = null;
const reply = (status: number, body: unknown) => {
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    sent = { url, init };
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
};
beforeEach(() => { sent = null; });
afterEach(() => { globalThis.fetch = realFetch; });

const ORDER = { orderNumber: 'VEL-261130-53PCNG', status: 'pending', paymentMethod: 'cash_on_delivery', paymentStatus: 'unpaid', customer: { fullName: 'A', city: 'B' }, items: [], subtotal: 1, deliveryFee: 0, total: 1, createdAt: '2026-11-30T10:00:00Z' };

describe('trackOrder', () => {
  test('sends exactly the order number and the phone as typed, by POST, to /orders/track', async () => {
    reply(200, { success: true, data: ORDER });
    const { trackOrder } = await import('../src/services/api');
    const out = await trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739 65 25 83' });
    assert.equal(out.orderNumber, 'VEL-261130-53PCNG');
    assert.equal(sent!.url, 'http://test.invalid/api/orders/track');
    assert.equal(sent!.init!.method, 'POST');
    assert.deepEqual(JSON.parse(String(sent!.init!.body)), { orderNumber: 'VEL-261130-53PCNG', phone: '0739 65 25 83' });
    assert.ok(!String(sent!.url).includes('0739'), 'the phone must never be in the URL');
  });

  test('"no matching order" (404 + code ORDER_NOT_FOUND) keeps its code so the screen can say so', async () => {
    reply(404, { success: false, code: 'ORDER_NOT_FOUND', message: 'We could not find an order matching those details.' });
    const { trackOrder } = await import('../src/services/api');
    await assert.rejects(trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739652583' }), (e: { code?: string; status?: number }) => e.code === 'ORDER_NOT_FOUND' && e.status === 404);
  });

  test('a server WITHOUT the tracking route (404 "Route not found.") is reported as TRACKING_UNAVAILABLE, never as "order not found"', async () => {
    reply(404, { success: false, message: 'Route not found.' });
    const { trackOrder } = await import('../src/services/api');
    await assert.rejects(trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739652583' }), (e: { code?: string; message?: string }) => e.code === 'TRACKING_UNAVAILABLE' && /does not support order tracking/.test(String(e.message)));
  });

  test('a 404 with an HTML / empty body (proxy, wrong URL) is also "unavailable"', async () => {
    reply(404, '<html>Not Found</html>');
    const { trackOrder } = await import('../src/services/api');
    await assert.rejects(trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739652583' }), (e: { code?: string }) => e.code === 'TRACKING_UNAVAILABLE');
  });

  test('429, 400 and 500 keep their own messages (not turned into "not found")', async () => {
    const { trackOrder } = await import('../src/services/api');
    reply(429, { success: false, message: 'Too many tracking attempts. Please try again in a few minutes.' });
    await assert.rejects(trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739652583' }), (e: { status?: number; code?: string }) => e.status === 429 && e.code === undefined);
    reply(400, { success: false, message: 'Validation failed.', errors: [{ field: 'phone', message: 'Enter the phone number you used at checkout.' }] });
    await assert.rejects(trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739652583' }), (e: { status?: number; errors?: unknown[] }) => e.status === 400 && e.errors!.length === 1);
    reply(500, { success: false, message: 'Internal server error.' });
    await assert.rejects(trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739652583' }), (e: { status?: number }) => e.status === 500);
  });

  test('an unreachable server is a network error, not "not found"', async () => {
    globalThis.fetch = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
    const { trackOrder } = await import('../src/services/api');
    await assert.rejects(trackOrder({ orderNumber: 'VEL-261130-53PCNG', phone: '0739652583' }), (e: { kind?: string }) => e.kind === 'network');
  });
});

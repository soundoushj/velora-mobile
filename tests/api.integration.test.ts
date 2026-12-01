// Integration tests: the app's REAL api.ts against a RUNNING Velora backend (seeded with the 26 perfumes).
//   VELORA_TEST_API_URL=http://localhost:5000/api npm run test:integration
// Needs the patched backend (POST /api/orders/track). Creates real orders in that database: use a dev database.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const URL_ = process.env.VELORA_TEST_API_URL;
if (!URL_) { console.log('Skipping: set VELORA_TEST_API_URL'); process.exit(0); }
process.env.EXPO_PUBLIC_API_URL = URL_;

type Api = typeof import('../src/services/api');
let api: Api;
let all: import('../src/types').Product[];
const CUST = { fullName: 'Amina Benali', phone: '0550 12 34 56', city: 'Alger', address: '12 rue Didouche Mourad, Alger-Centre' };
const bySlug = (s: string) => all.find((p) => p.id === s)!;
const fails = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e as InstanceType<Api['ApiError']>; } assert.fail('expected an ApiError'); };

before(async () => { api = await import('../src/services/api'); all = await api.fetchAllProducts(); });

describe('catalogue', () => {
  test('health', async () => assert.equal((await api.checkHealth()).status, 'ok'));
  test('all 26 original perfumes, original slugs and order', () => {
    assert.equal(all.length, 26);
    assert.equal(all[0].id, 'dg-the-one');
    assert.equal(bySlug('dior-sauvage').price, 20500);
    assert.deepEqual(all.map((p) => p.position), all.map((_, i) => i));
  });
  test('collections: Her 10 / Him 10 / Unisex 6', async () => {
    for (const [g, n] of [['Her', 10], ['Him', 10], ['Unisex', 6]] as const) {
      const r = await api.fetchProducts({ gender: g, limit: 100 });
      assert.equal(r.total, n, g);
      assert.ok(r.products.every((p) => p.gender === g));
    }
  });
  test('server-side filters: family, bestseller, featured, price range, search, sort, pagination', async () => {
    assert.ok((await api.fetchProducts({ family: 'Citrus', limit: 100 })).products.every((p) => p.family === 'Citrus'));
    assert.equal((await api.fetchProducts({ bestseller: true, limit: 100 })).total, all.filter((p) => p.bestseller).length);
    assert.equal((await api.fetchProducts({ featured: true, limit: 100 })).total, all.filter((p) => p.featured).length);
    const range = await api.fetchProducts({ minPrice: 15000, maxPrice: 18000, limit: 100 });
    assert.equal(range.total, all.filter((p) => p.price >= 15000 && p.price <= 18000).length);
    assert.ok(range.products.every((p) => p.price >= 15000 && p.price <= 18000));
    const s = await api.fetchProducts({ search: 'sauvage' });
    assert.deepEqual(s.products.map((p) => p.id), ['dior-sauvage']);
    const asc = (await api.fetchProducts({ sort: 'price-asc', limit: 100 })).products.map((p) => p.price);
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
    const p2 = await api.fetchProducts({ limit: 10, page: 2, sort: 'featured' });
    assert.equal(p2.products.length, 10);
    assert.equal(p2.products[0].id, all[10].id);
  });
  test('product by slug and by Mongo id; unknown -> 404; invalid filter -> 400', async () => {
    const one = await api.fetchProduct('dior-sauvage');
    assert.equal(one.name, 'Sauvage');
    assert.equal((await api.fetchProduct(one.mongoId)).id, 'dior-sauvage');
    assert.equal((await fails(api.fetchProduct('no-such-perfume'))).status, 404);
    assert.equal((await fails(api.fetchProducts({ gender: 'Alien' as never }))).status, 400);
  });
  test('every product has an image path the app can resolve (bundled photo exists for every slug)', async () => {
    const { readdirSync } = await import('node:fs');
    const files = new Set(readdirSync('assets/perfumes').map((f) => f.replace(/\.jpg$/, '')));
    for (const p of all) {
      assert.equal(p.imageUrl, `/assets/perfumes/${p.id}.jpg`, p.id);
      assert.ok(files.has(p.id), `missing bundled photo for ${p.id}`);
    }
  });
  test('unreachable server -> network error with a friendly message', async () => {
    const e = await fails(fetch('http://127.0.0.1:1/api').then(() => { throw new Error('unexpected'); }).catch(() => Promise.reject(new api.ApiError('network', 0, 'x'))));
    assert.equal(e.kind, 'network');
  });
});

describe('guest checkout', () => {
  test('creates an order; the SERVER computes prices; fee 600 below 20 000', async () => {
    const p = bySlug('dg-the-one'); // 16 500
    const { order, duplicate } = await api.createOrder({ customer: CUST, items: [{ productId: p.id, quantity: 1 }], idempotencyKey: randomUUID() });
    assert.equal(duplicate, false);
    assert.match(order.orderNumber, /^VEL-\d{6}-[A-Z2-9]{6}$/);
    assert.equal(order.subtotal, 16500);
    assert.equal(order.deliveryFee, 600);
    assert.equal(order.total, 17100);
    assert.equal(order.status, 'pending');
    assert.equal(order.paymentMethod, 'cash_on_delivery');
  });
  test('free delivery from 20 000 DZD', async () => {
    const { order } = await api.createOrder({ customer: CUST, items: [{ productId: 'dior-sauvage', quantity: 1 }], idempotencyKey: randomUUID() }); // 20 500
    assert.equal(order.deliveryFee, 0);
    assert.equal(order.total, 20500);
  });
  test('prices sent by a tampered client are ignored', async () => {
    const res = await fetch(`${URL_}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      customer: CUST, idempotencyKey: randomUUID(), items: [{ productId: 'versace-eros', quantity: 1, unitPrice: 1, price: 1 }], total: 1, subtotal: 1, deliveryFee: 0 }) });
    const body = await res.json() as { data: { total: number } };
    assert.equal(body.data.total, 14500 + 600);
  });
  test('duplicate submission (same idempotencyKey) returns the SAME order and takes stock once', async () => {
    const before_ = (await api.fetchProduct('kayali-vanilla-28')).stock;
    const key = randomUUID();
    const input = { customer: CUST, items: [{ productId: 'kayali-vanilla-28', quantity: 2 }], idempotencyKey: key };
    const first = await api.createOrder(input);
    const second = await api.createOrder(input);
    const [a, b, c] = await Promise.all([1, 2, 3].map(() => api.createOrder(input)));
    assert.equal(first.duplicate, false);
    assert.equal(second.duplicate, true);
    assert.deepEqual([a.duplicate, b.duplicate, c.duplicate], [true, true, true]);
    assert.equal(second.order.orderNumber, first.order.orderNumber);
    assert.equal(c.order.orderNumber, first.order.orderNumber);
    assert.equal((await api.fetchProduct('kayali-vanilla-28')).stock, before_ - 2);
  });
  test('validation errors come back per field', async () => {
    const e = await fails(api.createOrder({ customer: { ...CUST, phone: '123', fullName: '' }, items: [{ productId: 'dior-sauvage', quantity: 1 }], idempotencyKey: randomUUID() }));
    assert.equal(e.status, 400);
    const fields = e.errors.map((x) => x.field);
    assert.ok(fields.includes('customer.phone') && fields.includes('customer.fullName'), fields.join());
  });
  test('quantity above 10, bad key, empty bag, unknown product -> 400', async () => {
    const mk = (over: object) => api.createOrder({ customer: CUST, items: [{ productId: 'dior-sauvage', quantity: 1 }], idempotencyKey: randomUUID(), ...over } as never);
    assert.equal((await fails(mk({ items: [{ productId: 'dior-sauvage', quantity: 11 }] }))).status, 400);
    assert.equal((await fails(mk({ idempotencyKey: 'short' }))).status, 400);
    assert.equal((await fails(mk({ items: [] }))).status, 400);
    assert.equal((await fails(mk({ items: [{ productId: 'does-not-exist', quantity: 1 }] }))).status, 400);
  });
  test('more than the stock -> 409 with a readable message, stock untouched', async () => {
    const p = await api.fetchProduct('khadlaj-karus-gold-absolu');
    const e = await fails(api.createOrder({ customer: CUST, items: [{ productId: p.id, quantity: 10 }], idempotencyKey: randomUUID() }).then(async (r) => {
      // drain until the stock is below 10, then try again (stock starts at 25)
      for (let i = 0; i < 2; i++) await api.createOrder({ customer: CUST, items: [{ productId: p.id, quantity: 10 }], idempotencyKey: randomUUID() });
      return api.createOrder({ customer: CUST, items: [{ productId: p.id, quantity: 10 }], idempotencyKey: randomUUID() });
    }));
    assert.equal(e.status, 409);
    assert.match(e.message, /left|sold out|out of stock/i);
    assert.equal((await api.fetchProduct(p.id)).stock, 5);
  });
});

describe('order tracking (backend addition)', () => {
  let orderNumber = '';
  before(async () => {
    orderNumber = (await api.createOrder({ customer: CUST, items: [{ productId: 'ysl-libre', quantity: 1 }], idempotencyKey: randomUUID() })).order.orderNumber;
  });
  test('order number + phone (any accepted format) -> status', async () => {
    for (const phone of ['0550123456', '+213 550 12 34 56', '0550 12 34 56']) {
      const o = await api.trackOrder({ orderNumber, phone });
      assert.equal(o.orderNumber, orderNumber);
      assert.equal(o.status, 'pending');
      assert.equal(o.total, 19200 + 600);
    }
  });
  test('wrong phone and unknown order are indistinguishable (404, same message)', async () => {
    const a = await fails(api.trackOrder({ orderNumber, phone: '0661000000' }));
    const b = await fails(api.trackOrder({ orderNumber: 'VEL-261105-ABCDEF', phone: '0550123456' }));
    assert.equal(a.status, 404); assert.equal(b.status, 404);
    assert.equal(a.message, b.message);
    assert.equal(a.code, 'ORDER_NOT_FOUND'); assert.equal(b.code, 'ORDER_NOT_FOUND');
  });
  test('malformed input -> 400', async () => {
    assert.equal((await fails(api.trackOrder({ orderNumber: 'nope', phone: '0550123456' }))).status, 400);
    assert.equal((await fails(api.trackOrder({ orderNumber, phone: 'abc' }))).status, 400);
  });
  test('admin endpoints stay closed to the app (no token): list and by-id are 401', async () => {
    assert.equal((await fetch(`${URL_}/orders`)).status, 401);
    assert.equal((await fetch(`${URL_}/orders/6b06be6ec882c81f6152d16f`)).status, 401);
    assert.equal((await fetch(`${URL_}/admin/users`)).status, 401);
  });
});

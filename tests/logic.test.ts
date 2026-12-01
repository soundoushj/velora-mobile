// Unit tests for the pure logic (no network, no React Native): run with  npm test
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, isValidPhone, isValidOrderNumber, normalizeOrderNumber } from '../src/utils/phone';
import { validateCheckout, isValidIdempotencyKey } from '../src/utils/validation';
import { formatPrice, formatDateTime, firstName } from '../src/utils/format';
import { estimateTotals, deliveryFeeFor, amountForFreeDelivery, maxQtyFor } from '../src/utils/pricing';
import { planProductImage } from '../src/utils/productImage';
import { fingerprintOf } from '../src/utils/fingerprint';
import { applyFilters, DEFAULT_FILTERS, matchesQuery, activeFilterCount, parsePriceInput, familiesOf } from '../src/utils/search';
import { buildProductQuery, normalizeProduct } from '../src/services/api';
import type { Product, ProductDTO } from '../src/types';

describe('phone rules (same as the backend)', () => {
  test('normalisation', () => {
    for (const raw of ['0550 12 34 56', '+213 550 12 34 56', '00213550123456', '(0550) 12-34-56', '0550.12.34.56']) {
      assert.equal(normalizePhone(raw), '0550123456', raw);
    }
  });
  test('valid and invalid numbers', () => {
    for (const ok of ['0550123456', '0661234567', '0770123456', '021234567', '+33612345678', '+213 770 12 34 56']) assert.equal(isValidPhone(ok), true, ok);
    for (const bad of ['', 'abc', '055012345', '05501234567', '0150123456', '12345', '0550 12 34 5x']) assert.equal(isValidPhone(bad), false, bad);
  });
  test('order numbers', () => {
    assert.equal(isValidOrderNumber('VEL-261105-K7P2QX'), true);
    assert.equal(isValidOrderNumber(' vel-261105-k7p2qx '), true);
    assert.equal(normalizeOrderNumber(' vel-261105-k7p2qx '), 'VEL-261105-K7P2QX');
    for (const bad of ['', 'VEL-26110-K7P2QX', 'VEL-261105-K7P2Q0', 'VEL-261105-K7P2QXX', 'ABC-261105-K7P2QX']) assert.equal(isValidOrderNumber(bad), false, bad);
  });
});

describe('checkout validation', () => {
  const ok = { fullName: 'Amina Benali', phone: '0550 12 34 56', city: 'Alger', address: '12 rue Didouche Mourad' };
  test('a valid form has no errors', () => assert.deepEqual(validateCheckout(ok), {}));
  test('required fields', () => {
    const e = validateCheckout({ fullName: '', phone: '', city: ' ', address: '' });
    assert.deepEqual(Object.keys(e).sort(), ['address', 'city', 'fullName', 'phone']);
  });
  test('length, html and letter rules', () => {
    assert.ok(validateCheckout({ ...ok, fullName: 'A' }).fullName);
    assert.ok(validateCheckout({ ...ok, fullName: '12345' }).fullName); // needs letters
    assert.ok(validateCheckout({ ...ok, address: '<b>x</b> street' }).address);
    assert.ok(validateCheckout({ ...ok, address: 'abc' }).address); // min 5
    assert.ok(validateCheckout({ ...ok, phone: '12' }).phone);
    assert.equal(validateCheckout({ ...ok, fullName: 'سارة بن علي' }).fullName, undefined); // Arabic letters accepted
  });
  test('idempotency key format', () => {
    assert.equal(isValidIdempotencyKey('123e4567-e89b-12d3-a456-426614174000'), true);
    assert.equal(isValidIdempotencyKey('short'), false);
    assert.equal(isValidIdempotencyKey('has space has space has space'), false);
  });
});

describe('prices, delivery and totals (DZD)', () => {
  test('formatPrice', () => {
    assert.equal(formatPrice(16500), '16,500 DZD');
    assert.equal(formatPrice(600), '600 DZD');
    assert.equal(formatPrice(1234567), '1,234,567 DZD');
    assert.equal(formatPrice(0), '0 DZD');
  });
  test('delivery fee: 600 DZD below 20 000, free from 20 000, nothing for an empty bag', () => {
    assert.equal(deliveryFeeFor(19999), 600);
    assert.equal(deliveryFeeFor(20000), 0);
    assert.equal(deliveryFeeFor(48000), 0);
    assert.equal(deliveryFeeFor(0), 0);
    assert.equal(amountForFreeDelivery(15000), 5000);
    assert.equal(amountForFreeDelivery(25000), 0);
  });
  test('estimateTotals', () => {
    assert.deepEqual(estimateTotals([{ price: 16500, qty: 1 }]), { subtotal: 16500, deliveryFee: 600, total: 17100 });
    assert.deepEqual(estimateTotals([{ price: 16500, qty: 2 }]), { subtotal: 33000, deliveryFee: 0, total: 33000 });
    assert.deepEqual(estimateTotals([]), { subtotal: 0, deliveryFee: 0, total: 0 });
  });
  test('quantity limit = min(10, stock)', () => {
    assert.equal(maxQtyFor(25), 10);
    assert.equal(maxQtyFor(3), 3);
    assert.equal(maxQtyFor(0), 0);
  });
  test('dates and names', () => {
    assert.equal(formatDateTime('not a date'), '');
    assert.match(formatDateTime('2026-11-05T13:44:00Z'), /^\d{1,2} Nov 2026 · \d{2}:\d{2}$/);
    assert.equal(firstName('  Amina  Benali '), 'Amina');
  });
});

describe('product images', () => {
  const bundled = new Set(['dior-sauvage', 'ysl-libre']);
  test('the standard catalogue path uses the bundled photo (works offline)', () => {
    assert.deepEqual(planProductImage('dior-sauvage', '/assets/perfumes/dior-sauvage.jpg', bundled, ''), { kind: 'bundled', slug: 'dior-sauvage' });
    assert.deepEqual(planProductImage('dior-sauvage', '', bundled, ''), { kind: 'bundled', slug: 'dior-sauvage' });
  });
  test('an image an admin changed is downloaded from the asset host', () => {
    assert.deepEqual(planProductImage('dior-sauvage', '/assets/perfumes/new.jpg', bundled, 'https://velora.example'), { kind: 'remote', uri: 'https://velora.example/assets/perfumes/new.jpg' });
    assert.deepEqual(planProductImage('dior-sauvage', 'https://cdn.example/x.jpg', bundled, ''), { kind: 'remote', uri: 'https://cdn.example/x.jpg' });
  });
  test('a new perfume without a host falls back to the branded placeholder, never a random photo', () => {
    assert.deepEqual(planProductImage('brand-new', '/assets/perfumes/brand-new.jpg', bundled, ''), { kind: 'placeholder' });
    assert.deepEqual(planProductImage('brand-new', '/assets/perfumes/brand-new.jpg', bundled, 'https://velora.example'), { kind: 'remote', uri: 'https://velora.example/assets/perfumes/brand-new.jpg' });
    assert.deepEqual(planProductImage('brand-new', 'javascript:alert(1)', bundled, 'https://velora.example'), { kind: 'placeholder' });
  });
});

const dto = (o: Partial<ProductDTO> & { slug: string }): ProductDTO => ({
  _id: `id-${o.slug}`, name: o.slug, price: 10000, gender: 'Her', family: 'Floral', stock: 10, ...o,
});
const mk = (list: ProductDTO[]): Product[] => list.map(normalizeProduct);

describe('search and filters', () => {
  const products = mk([
    dto({ slug: 'a', name: 'Rose Noir', brand: 'Brand A', price: 9500, gender: 'Her', family: 'Floral', bestseller: true, notes: { top: ['Rose'], heart: [], base: ['Musk'] } }),
    dto({ slug: 'b', name: 'Oud Royal', brand: 'Brand B', price: 20500, gender: 'Him', family: 'Woody', stock: 0, notes: { top: ['Cedar'], heart: ['Oud'], base: [] } }),
    dto({ slug: 'c', name: 'Citrus Air', brand: 'Brand C', price: 15000, gender: 'Unisex', family: 'Citrus', bestseller: true }),
  ]);
  const f = (patch: object) => applyFilters(products, { ...DEFAULT_FILTERS, ...patch }).map((p) => p.id);
  test('keeps the API order by default and finds notes, brands and "for her"', () => {
    assert.deepEqual(f({}), ['a', 'b', 'c']);
    assert.deepEqual(f({ query: 'oud' }), ['b']);
    assert.deepEqual(f({ query: 'brand citrus' }), ['c']);
    assert.deepEqual(f({ query: 'for her' }), ['a']);
    assert.deepEqual(f({ query: 'rose musk' }), ['a']);
    assert.deepEqual(f({ query: 'zzz' }), []);
    assert.equal(matchesQuery(products[0], '   '), true);
  });
  test('gender, family, bestseller, stock and price filters combine', () => {
    assert.deepEqual(f({ gender: 'Him' }), ['b']);
    assert.deepEqual(f({ families: ['Floral', 'Citrus'] }), ['a', 'c']);
    assert.deepEqual(f({ bestsellerOnly: true }), ['a', 'c']);
    assert.deepEqual(f({ inStockOnly: true }), ['a', 'c']);
    assert.deepEqual(f({ minPrice: 10000, maxPrice: 20000 }), ['c']);
    assert.deepEqual(f({ minPrice: 20500 }), ['b']);
    assert.deepEqual(f({ bestsellerOnly: true, maxPrice: 9500 }), ['a']);
  });
  test('sorting', () => {
    assert.deepEqual(f({ sort: 'price-asc' }), ['a', 'c', 'b']);
    assert.deepEqual(f({ sort: 'price-desc' }), ['b', 'c', 'a']);
    assert.deepEqual(f({ sort: 'name' }), ['c', 'b', 'a'].sort((x, y) => products.find((p) => p.id === x)!.name.localeCompare(products.find((p) => p.id === y)!.name)));
  });
  test('helpers', () => {
    assert.deepEqual(familiesOf(products), ['Floral', 'Woody', 'Citrus']);
    assert.equal(activeFilterCount(DEFAULT_FILTERS), 0);
    assert.equal(activeFilterCount({ ...DEFAULT_FILTERS, families: ['Floral'], minPrice: 1, sort: 'name' }), 3);
    assert.equal(activeFilterCount({ ...DEFAULT_FILTERS, gender: 'Her' }, { genderLocked: true }), 0);
    assert.equal(parsePriceInput(''), null);
    assert.equal(parsePriceInput('15 000'), 15000);
    assert.equal(parsePriceInput('abc'), undefined);
    assert.equal(parsePriceInput('-5'), undefined);
  });
});

describe('API helpers', () => {
  test('product query string uses the backend parameter names and skips empty values', () => {
    assert.equal(buildProductQuery({}), '');
    assert.equal(buildProductQuery({ search: ' rose ', gender: 'Her', family: 'Floral', bestseller: true, minPrice: 10000, maxPrice: 20000, sort: 'price-asc', page: 2, limit: 12 }),
      '?search=rose&gender=Her&family=Floral&bestseller=true&minPrice=10000&maxPrice=20000&sort=price-asc&page=2&limit=12');
    assert.equal(buildProductQuery({ search: 'a&b=c' }), '?search=a%26b%3Dc');
    assert.equal(buildProductQuery({ inStock: false, featured: false }), '?featured=false&inStock=false');
  });
  test('normalizeProduct keeps the slug as id and tolerates missing fields', () => {
    const p = normalizeProduct({ _id: 'x', slug: 'dior-sauvage', name: 'Sauvage', price: 20500, gender: 'Him', family: 'Citrus' }, 3);
    assert.equal(p.id, 'dior-sauvage');
    assert.equal(p.brand, 'Velora');
    assert.deepEqual(p.notes, { top: [], heart: [], base: [] });
    assert.equal(p.stock, 0);
    assert.equal(p.position, 3);
  });
  test('checkout fingerprint ignores order, reflects quantities', () => {
    assert.equal(fingerprintOf([{ id: 'b', qty: 1 }, { id: 'a', qty: 2 }]), fingerprintOf([{ id: 'a', qty: 2 }, { id: 'b', qty: 1 }]));
    assert.notEqual(fingerprintOf([{ id: 'a', qty: 2 }]), fingerprintOf([{ id: 'a', qty: 3 }]));
  });
});

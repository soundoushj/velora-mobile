// Public order tracking tests (POST /api/orders/track). Same setup as orders.test.js:
// needs TEST_MONGODB_URI (a SEPARATE database whose name contains "test"). It erases that database.
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const request = require('supertest');
const mongoose = require('mongoose');

const { config } = require('../config');
const TEST_URI = process.env.TEST_MONGODB_URI;
const dbNameOk = TEST_URI && /test/i.test(new URL(TEST_URI.replace('mongodb+srv://', 'mongodb://')).pathname);
if (!TEST_URI || !dbNameOk) {
  console.log('Skipping tracking tests: set TEST_MONGODB_URI to a database whose name contains "test".');
  process.exit(0);
}
config.jwt.secret = config.jwt.secret || 'test-secret-test-secret-test-secret-123456';

const { connectDB } = require('../config/db');
const { createApp } = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

const roomy = { windowMs: 15 * 60 * 1000, apiMax: 10000, loginMax: 10000, orderMax: 10000, trackMax: 10000 };
const ADMIN = { name: 'Test Admin', email: 'admin@velora.test', password: 'AdminPass12345' };
const CUST = { fullName: 'Amina Benali', phone: '0550 12 34 56', city: 'Alger', address: '12 rue Didouche Mourad, Alger-Centre' };
const NOT_FOUND = 'We could not find an order matching those details.';

let app, orderNumber;
const track = (body, agent = app) => request(agent).post('/api/orders/track').send(body);

before(async () => {
  await connectDB(TEST_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Product.init(), Order.init()]);
  app = createApp({ rateLimit: roomy });
  await User.create({ ...ADMIN, passwordHash: await User.hashPassword(ADMIN.password), role: 'admin' });
  await Product.create({
    slug: 'track-a', name: 'Test track-a', brand: 'Velora', description: 'A fragrance used by the tracking tests.',
    price: 10000, category: 'Eau de parfum', stock: 100, gender: 'Unisex', family: 'Woody',
  });
  const res = await request(app).post('/api/orders').send({
    customer: CUST, items: [{ productId: 'track-a', quantity: 1 }], idempotencyKey: crypto.randomUUID(),
  });
  assert.equal(res.status, 201);
  orderNumber = res.body.data.orderNumber;
});
after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

describe('Tracking an order (public)', () => {
  test('order number + the phone used at checkout -> 200 with the public view', async () => {
    const res = await track({ orderNumber, phone: '0550123456' });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.orderNumber, orderNumber);
    assert.equal(res.body.data.status, 'pending');
    assert.equal(res.body.data.paymentMethod, 'cash_on_delivery');
    assert.equal(res.body.data.items.length, 1);
    assert.equal(res.body.data.total, 10600); // 10 000 + 600 delivery, calculated by the server
    assert.ok(res.body.data.createdAt && res.body.data.updatedAt);
  });

  test('the phone may be written in any accepted format, the order number in any case', async () => {
    for (const phone of ['0550 12 34 56', '+213 550 12 34 56', '00213550123456', '(0550) 12-34-56']) {
      const res = await track({ orderNumber: orderNumber.toLowerCase(), phone });
      assert.equal(res.status, 200, phone);
    }
    assert.equal((await track({ orderNumber: `  ${orderNumber}  `, phone: CUST.phone })).status, 200);
  });

  test('never returns the phone number, the address, ids or the idempotency key', async () => {
    const res = await track({ orderNumber, phone: CUST.phone });
    const raw = JSON.stringify(res.body);
    assert.ok(!raw.includes('0550123456'));
    assert.ok(!raw.includes('Didouche'));
    assert.ok(!/idempotency/i.test(raw));
    assert.equal(res.body.data._id, undefined);
    assert.equal(res.body.data.customer.phone, undefined);
    assert.equal(res.body.data.customer.address, undefined);
    assert.equal(res.headers['cache-control'], 'no-store');
  });

  test('a wrong phone number and an unknown order give the SAME 404 (no way to learn which orders exist)', async () => {
    const wrongPhone = await track({ orderNumber, phone: '0661 00 00 00' });
    const unknown = await track({ orderNumber: 'VEL-261105-ABCDEF', phone: CUST.phone });
    assert.equal(wrongPhone.status, 404);
    assert.equal(unknown.status, 404);
    assert.deepEqual(wrongPhone.body, unknown.body);
    assert.equal(wrongPhone.body.message, NOT_FOUND);
    assert.equal(wrongPhone.body.code, 'ORDER_NOT_FOUND');
    assert.equal(unknown.body.code, 'ORDER_NOT_FOUND');
  });

  test('a phone that only starts with / contains the right digits does not match', async () => {
    assert.equal((await track({ orderNumber, phone: '055012345' })).status, 400); // too short: invalid phone
    assert.equal((await track({ orderNumber, phone: '05501234567' })).status, 400); // too long
    assert.equal((await track({ orderNumber, phone: '0550123457' })).status, 404); // valid format, wrong digit
  });

  test('malformed input -> 400 and nothing is looked up', async () => {
    for (const body of [
      {}, { orderNumber }, { phone: CUST.phone },
      { orderNumber: 'hello', phone: CUST.phone },
      { orderNumber: 'VEL-26110-ABCDEF', phone: CUST.phone },
      { orderNumber: 'VEL-261105-ABCDE0', phone: CUST.phone }, // 0 is not in the order-number alphabet
      { orderNumber, phone: 'abc' },
      { orderNumber, phone: '' },
    ]) {
      const res = await track(body);
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  test('NoSQL operator injection is rejected', async () => {
    for (const body of [
      { orderNumber: { $ne: null }, phone: CUST.phone },
      { orderNumber, phone: { $ne: null } },
      { orderNumber: [orderNumber], phone: CUST.phone },
      { orderNumber: { $regex: '.*' }, phone: { $regex: '.*' } },
    ]) {
      const res = await track(body);
      assert.ok([400, 404].includes(res.status) && res.status !== 200, JSON.stringify(body));
      assert.equal(res.body.success, false);
    }
  });

  test('the status the administrator sets is what the customer sees', async () => {
    const token = (await request(app).post('/api/auth/login').send({ email: ADMIN.email, password: ADMIN.password })).body.data.token;
    const saved = await Order.findOne({ orderNumber });
    const patch = await request(app).patch(`/api/orders/${saved._id}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'confirmed' });
    assert.equal(patch.status, 200);
    const res = await track({ orderNumber, phone: CUST.phone });
    assert.equal(res.body.data.status, 'confirmed');
  });

  test('the administrator order endpoints are still protected (no public listing, no public lookup by id)', async () => {
    assert.equal((await request(app).get('/api/orders')).status, 401);
    assert.equal((await request(app).get('/api/orders/track')).status, 401); // GET is not the tracking route
    const saved = await Order.findOne({ orderNumber });
    assert.equal((await request(app).get(`/api/orders/${saved._id}`)).status, 401);
  });

  test('GET is not accepted for tracking, so details never end up in a URL', async () => {
    const res = await request(app).get('/api/orders/track').query({ orderNumber, phone: CUST.phone });
    assert.equal(res.status, 401);
  });
});

describe('Tracking orders whose phone was stored in another format', () => {
  // Orders can reach the database in several ways (website, mobile app, older versions, manual edits), so the stored phone
  // is not always what today's validators would produce. These documents are inserted directly, bypassing the API.
  const stored = {
    'VEL-261130-FMT2AA': '+213739652583',
    'VEL-261130-FMT3AA': '213739652583',
    'VEL-261130-FMT4AA': '00213739652583',
    'VEL-261130-FMT5AA': '07 39 65 25 83',
    'VEL-261130-FMT6AA': ' 0739652583 ',
    'VEL-261130-FMT7AA': '739652583',
    'VEL-261130-FMT8AA': '+213 (0) 739 65 25 83',
  };
  before(async () => {
    const tpl = (await Order.findOne({ orderNumber }).lean());
    for (const [num, phone] of Object.entries(stored)) {
      const { _id, ...rest } = tpl;
      await Order.collection.insertOne({ ...rest, orderNumber: num, idempotencyKey: `fixture-${num.toLowerCase()}-xxxxxxxxxx`, customer: { ...tpl.customer, phone } });
    }
  });

  test('the same line matches whichever way it was stored or typed', async () => {
    for (const num of Object.keys(stored)) {
      for (const typed of ['0739652583', '0739 65 25 83', '+213 739 65 25 83', '00213739652583']) {
        const res = await track({ orderNumber: num, phone: typed });
        assert.equal(res.status, 200, `${num} stored as ${stored[num]} typed as ${typed}`);
        assert.equal(res.body.data.orderNumber, num);
      }
    }
  });

  test('a different subscriber number still does not match, however it is written', async () => {
    for (const num of Object.keys(stored)) {
      for (const typed of ['0739652584', '0539652583', '0639652583', '+213 739 65 25 84']) {
        const res = await track({ orderNumber: num, phone: typed });
        assert.equal(res.status, 404, `${num} typed as ${typed}`);
        assert.equal(res.body.code, 'ORDER_NOT_FOUND');
      }
    }
  });

  test('an order with no phone stored can never be matched', async () => {
    const tpl = await Order.findOne({ orderNumber }).lean();
    const { _id, ...rest } = tpl;
    await Order.collection.insertOne({ ...rest, orderNumber: 'VEL-261130-NOPHNE', idempotencyKey: 'fixture-nophone-xxxxxxxxxxxx', customer: { fullName: 'X', city: 'Y' } });
    assert.equal((await track({ orderNumber: 'VEL-261130-NOPHNE', phone: CUST.phone })).status, 404);
  });
});

describe('Tracking rate limit', () => {
  test('too many attempts from one IP -> 429 with Retry-After', async () => {
    const strict = createApp({ rateLimit: { ...roomy, trackMax: 3 } });
    for (let i = 0; i < 3; i += 1) assert.equal((await track({ orderNumber, phone: '0661 00 00 00' }, strict)).status, 404);
    const blocked = await track({ orderNumber, phone: CUST.phone }, strict); // even the correct phone is blocked now
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers['retry-after']);
  });
});

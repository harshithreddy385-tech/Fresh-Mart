import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testPgDir = path.resolve(__dirname, '../data/test_pgdata');

// Isolate test database
fs.rmSync(testPgDir, { recursive: true, force: true });
process.env.PG_DATA_DIR = testPgDir;
process.env.DATABASE_URL = '';
process.env.ADMIN_EMAIL = 'admin@example.test';
process.env.ADMIN_PASSWORD = 'TestAdmin@123';

const { initDb, closeDb, query } = await import('../src/db/index.js');
const { seedIfEmpty } = await import('../src/db/seed.js');
const { createApp } = await import('../src/app.js');

let server;
let baseUrl;
let userToken;
let adminToken;
let testProductId;
let createdOrderId;

before(async () => {
  await initDb();
  await seedIfEmpty();
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closeDb();
  fs.rmSync(testPgDir, { recursive: true, force: true });
});

async function api(pathUrl, options = {}) {
  const res = await fetch(`${baseUrl}${pathUrl}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Health check and seeded store config', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  const cfg = await api('/api/store/config');
  assert.equal(cfg.status, 200);
  assert.ok(cfg.data.categories.length >= 10);
  assert.ok(cfg.data.banners.length >= 3);
});

test('Auth login (user and admin) and protected route enforcement', async () => {
  const unauth = await api('/api/cart');
  assert.equal(unauth.status, 401);

  const userLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'user@freshmart.local', password: 'User@123' }),
  });
  assert.equal(userLogin.status, 200);
  assert.ok(userLogin.data.token);
  userToken = userLogin.data.token;

  // A populated database from an older version must still reconcile the admin.
  await query(
    "UPDATE users SET password_hash = 'stale-hash', role = 'user' WHERE email = $1",
    [process.env.ADMIN_EMAIL]
  );
  await query('DELETE FROM app_migrations WHERE migration = $1', [
    `bootstrap_admin_${process.env.ADMIN_EMAIL}`,
  ]);
  await seedIfEmpty();

  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.data.user.role, 'admin');
  adminToken = adminLogin.data.token;

  const forbiddenAdmin = await api('/api/admin/analytics', {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  assert.equal(forbiddenAdmin.status, 403);
});

test('Customers can sign up with their own credentials and invalid logins are rejected', async () => {
  const email = `customer-${Date.now()}@example.test`;
  const signup = await api('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: 'New Customer', email, password: 'MyOwnPass123' }),
  });
  assert.equal(signup.status, 201);
  assert.equal(signup.data.user.email, email);
  assert.equal(signup.data.user.role, 'user');

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'MyOwnPass123' }),
  });
  assert.equal(login.status, 200);
  assert.ok(login.data.token);

  const invalidLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'wrong-password' }),
  });
  assert.equal(invalidLogin.status, 401);
});

test('Product listing, cart persistence, and verified online payment flow', async () => {
  const prods = await api('/api/store/products?search=Olive');
  assert.equal(prods.status, 200);
  assert.ok(prods.data.products.length >= 1);
  testProductId = prods.data.products[0].id;
  const initialStock = prods.data.products[0].stock;

  const addCart = await api('/api/cart/items', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({ productId: testProductId, quantity: 2 }),
  });
  assert.equal(addCart.status, 200);
  assert.equal(addCart.data.items.length, 1);

  const legacyUpiCheckout = await api('/api/orders/checkout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({ paymentMethod: 'upi_test' }),
  });
  assert.equal(legacyUpiCheckout.status, 400);

  const addrRes = await api('/api/addresses', {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  const addressId = addrRes.data.addresses[0].id;

  const checkout = await api('/api/orders/checkout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({
      addressId,
      paymentMethod: 'razorpay_test',
      couponCode: 'WELCOME10',
    }),
  });
  assert.equal(checkout.status, 201);
  createdOrderId = checkout.data.order.id;
  assert.equal(checkout.data.order.payment_status, 'awaiting_verification');
  assert.equal(checkout.data.razorpay.simulated, true);

  // Stock decremented
  const prodAfter = await api(`/api/store/products/${testProductId}`);
  assert.equal(prodAfter.data.product.stock, initialStock - 2);

  // Simulate a successful Razorpay test payment and verify the signature.
  const signed = await api(`/api/orders/${createdOrderId}/razorpay-test-sign`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
  });
  assert.equal(signed.status, 200);
  const verify = await api(`/api/orders/${createdOrderId}/verify-razorpay`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify(signed.data),
  });
  assert.equal(verify.status, 200);
  assert.equal(verify.data.order.payment_status, 'paid');
  assert.equal(verify.data.order.order_status, 'confirmed');
});

test('Admin analytics and product creation', async () => {
  const analytics = await api('/api/admin/analytics', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(analytics.status, 200);
  assert.ok(analytics.data.summary.total_orders >= 4);

  const createProd = await api('/api/admin/products', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      name: 'Test Wireless Mouse',
      price: 899,
      stock: 15,
      unit: '1 Unit',
    }),
  });
  assert.equal(createProd.status, 201);
  assert.equal(createProd.data.product.name, 'Test Wireless Mouse');
});

/**
 * Server-side smoke test. Requires PocketBase running with MONNIFY_MOCK_MODE=1
 * (and no Monnify keys) so the payment flow can complete locally.
 *
 * Usage: node scripts/smoke.mjs
 */
import assert from 'node:assert/strict';

const BASE = (process.env.PB_URL || 'http://127.0.0.1:8090').replace(/\/+$/, '');
const SUPER = { identity: 'admin@omaha.test', password: 'OmahaAdmin123!' };
const ADMIN = { identity: 'admin@omaha.test', password: 'OmahaAdmin123!' };
const CUSTOMER = { identity: 'ada@omahabags.test', password: 'Customer123!' };

let passed = 0;

async function call(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = token;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: response.status, ok: response.ok, body: json };
}

function check(label, condition, detail = '') {
  if (!condition) {
    console.error(`FAIL ${label}${detail ? ` :: ${detail}` : ''}`);
    process.exitCode = 1;
    return;
  }
  passed += 1;
  console.log(`ok   ${label}`);
}

async function authSuper() {
  const result = await call('/api/collections/_superusers/auth-with-password', { method: 'POST', body: SUPER });
  assert.equal(result.status, 200, 'superuser auth failed');
  return result.body.token;
}

async function authUser(credentials) {
  const result = await call('/api/collections/users/auth-with-password', { method: 'POST', body: credentials });
  assert.equal(result.status, 200, `user auth failed for ${credentials.identity}`);
  return result.body.token;
}

async function main() {
  const superToken = await authSuper();
  const adminToken = await authUser(ADMIN);
  const customerToken = await authUser(CUSTOMER);

  const productList = await call('/api/collections/products/records?perPage=20&filter=published=true');
  const product = productList.body.items.find((entry) => entry.stock > 0);
  assert.ok(product, 'no in-stock product to test');

  const variantList = await call(
    `/api/collections/product_variants/records?perPage=5&filter=${encodeURIComponent(`product="${product.id}" && stock > 0`)}`,
  );
  const variant = variantList.body.items[0];

  const unitPrice = variant?.price_override || (product.discount_price > 0 ? product.discount_price : product.price);
  const line = { productId: product.id, variantId: variant?.id ?? null, quantity: 1 };

  // 1. Server-side pricing
  const quote = await call('/api/omaha/quote', { method: 'POST', body: { items: [line] } });
  check('quote returns 200', quote.status === 200, JSON.stringify(quote.body));
  check('quote prices the line server-side', quote.body.pricing.subtotal === unitPrice);
  check('quote returns a positive total', quote.body.pricing.total > 0);

  // 2. Overselling is rejected
  const overstock = await call('/api/omaha/quote', {
    method: 'POST',
    body: { items: [{ ...line, quantity: 9999 }] },
  });
  check('over-stock quote is rejected', overstock.status === 400);

  // 3. Pumping prices from the client is ignored
  const tampered = await call('/api/omaha/quote', {
    method: 'POST',
    body: { items: [{ ...line, price: 1, total: 1 }] },
  });
  check('client-supplied prices are ignored', tampered.body.pricing.subtotal === unitPrice);

  const stockBefore = variant
    ? (await call(`/api/collections/product_variants/records/${variant.id}`)).body.stock
    : (await call(`/api/collections/products/records/${product.id}`)).body.stock;
  const aggregateBefore = (await call(`/api/collections/products/records/${product.id}`)).body.stock;

  // 4. Checkout creates an order and reserves stock
  const checkout = await call('/api/omaha/checkout', {
    method: 'POST',
    body: {
      items: [line],
      customer: { name: 'Smoke Tester', email: 'smoke@omaha.test', phone: '+2348000000000' },
      address: {
        recipient_name: 'Smoke Tester',
        phone: '+2348000000000',
        address: '1 Test Street',
        city: 'Lagos',
        state: 'Lagos',
        country: 'Nigeria',
        postal_code: '100001',
        instructions: '',
      },
      notes: 'Automated smoke test',
    },
  });
  check('checkout returns 200', checkout.status === 200, JSON.stringify(checkout.body));
  const order = checkout.body.order;
  check('order total matches server quote', order.total === quote.body.pricing.total);
  check('order starts as pending', order.payment_status === 'pending');
  check('order uses Monnify', order.payment_provider === 'monnify');
  check('payment initialized in mock mode', checkout.body.payment?.mock === true);
  check('payment provider is Monnify', checkout.body.payment?.provider === 'monnify');
  check('checkout returns a reference', Boolean(checkout.body.payment?.reference));

  const stockAfter = variant
    ? (await call(`/api/collections/product_variants/records/${variant.id}`)).body.stock
    : (await call(`/api/collections/products/records/${product.id}`)).body.stock;
  check('variant stock reserved', stockAfter === stockBefore - 1, `${stockBefore} -> ${stockAfter}`);
  const aggregateAfter = (await call(`/api/collections/products/records/${product.id}`)).body.stock;
  check('aggregate stock reserved', aggregateAfter === aggregateBefore - 1);

  // 5. Admin authorization
  const statsAnon = await call('/api/omaha/admin/stats');
  check('admin stats rejects guests', statsAnon.status === 401 || statsAnon.status === 403);
  const statsCustomer = await call('/api/omaha/admin/stats', { token: customerToken });
  check('admin stats rejects customers', statsCustomer.status === 403);
  const statsAdmin = await call('/api/omaha/admin/stats', { token: adminToken });
  check('admin stats allows administrators', statsAdmin.status === 200);
  check('stats report paid revenue', typeof statsAdmin.body.totals.revenue === 'number');

  // 6. Customers cannot change order totals
  const tamperOrder = await call(`/api/collections/orders/records/${order.id}`, {
    method: 'PATCH',
    token: customerToken,
    body: { total: 1 },
  });
  check('customers cannot edit order totals', tamperOrder.status === 403 || tamperOrder.status === 404, String(tamperOrder.status));

  // 7. Payment verification is server-side and idempotent
  const verify = await call('/api/omaha/payments/verify', {
    method: 'POST',
    body: { reference: checkout.body.payment.reference },
  });
  check('payment verification succeeds', verify.status === 200, JSON.stringify(verify.body));
  check('order is marked paid', verify.body.order.payment_status === 'paid');
  const verifyAgain = await call('/api/omaha/payments/verify', {
    method: 'POST',
    body: { reference: checkout.body.payment.reference },
  });
  check('payment verification is idempotent', verifyAgain.body.alreadyPaid === true);

  // 8. Refund restores stock
  const refund = await call(`/api/omaha/admin/orders/${order.id}/refund`, {
    method: 'POST',
    token: adminToken,
  });
  check('admin refund succeeds', refund.status === 200, JSON.stringify(refund.body));
  check('refund restores payment status', refund.body.payment_status === 'refunded');
  const restored = variant
    ? (await call(`/api/collections/product_variants/records/${variant.id}`)).body.stock
    : (await call(`/api/collections/products/records/${product.id}`)).body.stock;
  check('refund restores stock', restored === stockBefore, `${restored} vs ${stockBefore}`);

  // 9. Cleanup
  const cleanup = await call(`/api/collections/orders/records/${order.id}`, {
    method: 'DELETE',
    token: superToken,
  });
  check('smoke order cleaned up', cleanup.status === 204 || cleanup.status === 200);

  console.log(`\n${passed} checks passed${process.exitCode ? ', with failures' : ''}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

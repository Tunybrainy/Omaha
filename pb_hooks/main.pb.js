/// <reference path="../pb_data/types.d.ts" />
/**
 * Omaha server hooks: order creation, server-side pricing/stock reservation,
 * Monnify initialization/verification, admin operations and guard rails.
 * Loaded by PocketBase from pb_hooks/main.pb.js.
 */

/**
 * PocketBase serializes every handler into its own isolated program, so each
 * handler requires the shared commerce module itself (documented JSVM caveat).
 */

/**
 * Apply deployment environment settings on every start. Only values present in
 * the environment are applied, so local Dashboard edits still work when the
 * variables are unset.
 */
onBootstrap((e) => {
  e.next();
  const appOrigin = ($os.getenv('APP_ORIGIN') || '').replace(/\/+$/, '');
  const smtpHost = $os.getenv('SMTP_HOST') || '';
  if (!appOrigin && !smtpHost) return;
  try {
    const settings = e.app.settings();
    if (appOrigin) settings.meta.appURL = appOrigin;
    const senderEmail = $os.getenv('SMTP_SENDER_EMAIL');
    if (senderEmail) settings.meta.senderAddress = senderEmail;
    const senderName = $os.getenv('SMTP_SENDER_NAME');
    if (senderName) settings.meta.senderName = senderName;
    if (smtpHost) {
      const port = Number($os.getenv('SMTP_PORT') || 587);
      settings.smtp.enabled = true;
      settings.smtp.host = smtpHost;
      settings.smtp.port = port;
      settings.smtp.username = $os.getenv('SMTP_USERNAME') || '';
      settings.smtp.password = $os.getenv('SMTP_PASSWORD') || '';
      settings.smtp.tls =
        $os.getenv('SMTP_TLS') === '1' || $os.getenv('SMTP_TLS') === 'true' || port === 465;
    }
    e.app.save(settings);
  } catch (err) {
    console.log('Could not apply environment settings: ' + (err && err.message ? err.message : err));
  }
});

// ---------------------------------------------------------------------------
// Guard rails
// ---------------------------------------------------------------------------

onRecordCreate((e) => {
  // OAuth2 sign-ups bypass create requests; give them the customer role.
  if (!e.record.get('role')) e.record.set('role', 'customer');
  e.next();
}, 'users');

onRecordCreateRequest((e) => {
  // Customers may never self-assign a role or verification status.
  const privileged =
    (e.hasSuperuserAuth && e.hasSuperuserAuth()) || (e.auth && e.auth.get('role') === 'admin');
  if (!privileged) {
    e.record.set('role', 'customer');
    e.record.set('verified', false);
  }
  e.next();
}, 'users');

onRecordUpdateRequest((e) => {
  if (e.hasSuperuserAuth && e.hasSuperuserAuth()) return e.next();
  if (e.auth && e.auth.get('role') === 'admin') return e.next();

  // Non-admins can update their profile, but not their role or verification.
  const original = e.record.original();
  if (original) {
    e.record.set('role', original.get('role'));
    e.record.set('verified', original.getBool('verified'));
  } else {
    e.record.set('role', 'customer');
  }
  e.next();
}, 'users');

onRecordCreateRequest((e) => {
  e.record.set('status', 'pending');
  const isSuperuser = e.hasSuperuserAuth && e.hasSuperuserAuth();
  if (e.auth && !isSuperuser) {
    e.record.set('user', e.auth.id);
    e.record.set('author_name', e.auth.get('name') || e.auth.get('email'));

    let verified = false;
    try {
      const purchased = e.app.findFirstRecordByFilter(
        'order_items',
        'product = {:product} && order.user = {:user} && order.payment_status = "paid"',
        { product: e.record.get('product'), user: e.auth.id },
      );
      verified = !!purchased;
    } catch (err) {
      verified = false;
    }
    e.record.set('verified_purchase', verified);
  }
  e.next();
}, 'reviews');

onRecordCreateRequest((e) => {
  const email = String(e.record.get('email') || '').trim().toLowerCase();
  e.record.set('email', email);
  e.record.set('status', 'subscribed');
  e.next();
}, 'newsletter_subscribers');

onRecordCreateRequest((e) => {
  // Only one settings singleton may exist.
  const existing = e.app.findRecordsByFilter('store_settings', '', '', 1, 0);
  if (existing.length > 0) {
    throw new BadRequestError('Store settings already exist.');
  }
  e.record.set('updated_by', e.auth ? e.auth.id : '');
  e.next();
}, 'store_settings');

// ---------------------------------------------------------------------------
// Storefront: quote
// ---------------------------------------------------------------------------

routerAdd('POST', '/api/omaha/quote', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  const body = e.requestInfo().body || {};
  const priced = omaha.priceCart(e.app, body.items, body.couponCode);
  return e.json(200, omaha.serializePricing(priced));
});

// ---------------------------------------------------------------------------
// Storefront: checkout
// ---------------------------------------------------------------------------

routerAdd('POST', '/api/omaha/checkout', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  const body = e.requestInfo().body || {};
  const customer = omaha.validateCustomer(body.customer);
  const address = omaha.validateAddress(body.address);
  const couponCode = omaha.text(body.couponCode, 64).toUpperCase();
  const notes = omaha.text(body.notes, 2000);

  const orderNumber = omaha.generateOrderNumber();
  const reference = omaha.generateReference(orderNumber);
  const userId = e.auth ? e.auth.id : '';

  let createdOrder = null;

  $app.runInTransaction((txApp) => {
    const priced = omaha.priceCart(txApp, body.items, couponCode);

    const collection = txApp.findCollectionByNameOrId('orders');
    const order = new Record(collection);
    order.set('order_number', orderNumber);
    if (userId) order.set('user', userId);
    order.set('customer_name', customer.name);
    order.set('customer_email', customer.email);
    order.set('customer_phone', customer.phone);
    order.set('shipping_address', address);
    order.set('subtotal', priced.subtotal);
    order.set('shipping_fee', priced.shippingFee);
    order.set('discount', priced.discount);
    order.set('tax', priced.tax);
    order.set('total', priced.total);
    order.set('coupon_code', priced.coupon ? String(priced.coupon.get('code')) : '');
    order.set('payment_provider', 'monnify');
    order.set('payment_reference', reference);
    order.set('payment_status', 'pending');
    order.set('status', 'pending');
    order.set('notes', notes);
    txApp.save(order);

    const itemsCollection = txApp.findCollectionByNameOrId('order_items');
    for (let i = 0; i < priced.lines.length; i++) {
      const line = priced.lines[i];

      if (line.variant) {
        const stock = omaha.toInt(line.variant.get('stock'));
        if (stock < line.quantity) {
          throw new BadRequestError('“' + line.name + '” just sold out. Please adjust your bag.');
        }
        line.variant.set('stock', stock - line.quantity);
        txApp.save(line.variant);
        // Mirror the aggregate product stock shown on storefront cards.
        const productStock = omaha.toInt(line.product.get('stock'));
        line.product.set('stock', Math.max(0, productStock - line.quantity));
        txApp.save(line.product);
        omaha.logInventory(txApp, line.productId, line.variantId, -line.quantity, 'Order ' + orderNumber, userId);
      } else {
        const stock = omaha.toInt(line.product.get('stock'));
        if (stock < line.quantity) {
          throw new BadRequestError('“' + line.name + '” just sold out. Please adjust your bag.');
        }
        line.product.set('stock', stock - line.quantity);
        txApp.save(line.product);
        omaha.logInventory(txApp, line.productId, null, -line.quantity, 'Order ' + orderNumber, userId);
      }

      const item = new Record(itemsCollection);
      item.set('order', order.id);
      item.set('product', line.productId);
      if (line.variantId) item.set('variant', line.variantId);
      item.set('product_name', line.name);
      item.set('product_image', line.image);
      item.set('sku', line.sku);
      item.set('variant_label', line.variantLabel);
      item.set('unit_price', line.unitPrice);
      item.set('quantity', line.quantity);
      item.set('total', line.lineTotal);
      txApp.save(item);
    }

    if (priced.coupon) {
      priced.coupon.set('used_count', omaha.toInt(priced.coupon.get('used_count')) + 1);
      txApp.save(priced.coupon);
    }

    omaha.createPaymentRecord(txApp, order, 'pending');
    createdOrder = txApp.findRecordById('orders', order.id);
  });

  const order = createdOrder;
  let payment = null;
  let paymentError = '';
  try {
    payment = omaha.initializeMonnify(order);
  } catch (err) {
    // The order and stock reservation are already committed; return it so the
    // customer can retry payment from the confirmation page.
    paymentError = err && err.message ? err.message : 'We could not start the payment.';
  }

  const items = $app.findRecordsByFilter('order_items', 'order = {:order}', '', 100, 0, {
    order: order.id,
  });

  return e.json(200, {
    order: order,
    items: items,
    payment: payment,
    paymentError: paymentError,
  });
});

// ---------------------------------------------------------------------------
// Storefront: payment verification
// ---------------------------------------------------------------------------

routerAdd('POST', '/api/omaha/payments/initialize', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  const body = e.requestInfo().body || {};
  const orderNumber = omaha.text(body.orderNumber, 40);
  const email = omaha.text(body.email, 254).toLowerCase();
  let order;
  try {
    order = e.app.findFirstRecordByFilter('orders', 'order_number = {:number}', { number: orderNumber });
  } catch (err) {
    throw new NotFoundError('Order not found.');
  }
  if (String(order.get('customer_email')).toLowerCase() !== email) {
    throw new ForbiddenError('These details do not match the order.');
  }
  if (order.get('payment_status') === 'paid') {
    throw new BadRequestError('This order has already been paid.');
  }
  if (order.get('status') === 'cancelled') {
    throw new BadRequestError('This order was cancelled. Please place a new order.');
  }
  return e.json(200, omaha.initializeMonnify(order));
});

routerAdd('POST', '/api/omaha/payments/verify', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  const body = e.requestInfo().body || {};
  const reference = omaha.text(body.reference, 120);
  if (!reference) throw new BadRequestError('A payment reference is required.');

  let order;
  try {
    order = e.app.findFirstRecordByFilter('orders', 'payment_reference = {:ref}', { ref: reference });
  } catch (err) {
    throw new NotFoundError('We could not find an order for this payment.');
  }

  if (order.get('payment_status') === 'paid') {
    return e.json(200, { order: order, alreadyPaid: true, status: 'paid' });
  }
  if (!omaha.MOCK_MODE && !omaha.PAYMENT_CONFIGURED) {
    throw new BadRequestError('Payments are not configured on this store.');
  }

  let verification = null;
  let success = false;
  let pending = false;

  if (omaha.MOCK_MODE && !omaha.PAYMENT_CONFIGURED) {
    verification = { mode: 'mock', provider: 'monnify', reference: reference, verified_at: new Date().toISOString() };
    success = true;
  } else {
    const checked = omaha.verifyMonnify(order, reference);
    verification = checked.verification;
    success = checked.success;
    pending = checked.pending;
  }

  if (pending) {
    throw new BadRequestError(
      'Your payment is still pending with Monnify. Please wait a moment and check again.',
    );
  }

  if (!success) {
    omaha.markOrderFailed(e.app, order, verification, reference);
    throw new BadRequestError(
      'We could not confirm this payment with Monnify. If you were charged, please contact us with your order number.',
    );
  }

  omaha.markOrderPaid(e.app, order, verification, reference);
  const updated = e.app.findRecordById('orders', order.id);
  return e.json(200, { order: updated, alreadyPaid: false, status: 'paid' });
});

// ---------------------------------------------------------------------------
// Guest order lookup (order number + email)
// ---------------------------------------------------------------------------

routerAdd('GET', '/api/omaha/orders/lookup', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  const query = e.requestInfo().query || {};
  const number = omaha.text(query.number, 40);
  const email = omaha.text(query.email, 254).toLowerCase();
  if (!number || !email) throw new BadRequestError('Order number and email are required.');

  let order;
  try {
    order = e.app.findFirstRecordByFilter('orders', 'order_number = {:number}', { number: number });
  } catch (err) {
    throw new NotFoundError('Order not found.');
  }
  if (String(order.get('customer_email')).toLowerCase() !== email) {
    throw new ForbiddenError('These details do not match the order.');
  }

  const items = e.app.findRecordsByFilter('order_items', 'order = {:order}', '', 100, 0, {
    order: order.id,
  });
  return e.json(200, { order: order, items: items });
});

// ---------------------------------------------------------------------------
// Admin: dashboard stats
// ---------------------------------------------------------------------------

routerAdd('GET', '/api/omaha/admin/stats', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  omaha.requireAdmin(e);

  const settings = omaha.getSettings(e.app);
  const orders = e.app.findRecordsByFilter('orders', '', '-created', 5000, 0);
  const products = e.app.findRecordsByFilter('products', '', '', 5000, 0);
  const users = e.app.findRecordsByFilter('users', 'role != "admin"', '', 5000, 0);
  const lowStock = [];

  let revenue = 0;
  let pendingOrders = 0;
  let paidOrders = 0;
  const byDay = {};
  const statusCounts = {};

  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    const status = String(order.get('status') || 'pending');
    statusCounts[status] = (statusCounts[status] || 0) + 1;
    if (status === 'pending' || status === 'confirmed' || status === 'processing') pendingOrders++;
    if (order.get('payment_status') === 'paid') {
      paidOrders++;
      revenue += omaha.toInt(order.get('total'));
      const day = String(order.get('created')).slice(0, 10);
      if (!byDay[day]) byDay[day] = { date: day, revenue: 0, orders: 0 };
      byDay[day].revenue += omaha.toInt(order.get('total'));
      byDay[day].orders += 1;
    }
  }

  const salesByDay = [];
  for (let d = 13; d >= 0; d--) {
    const date = new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
    salesByDay.push(byDay[date] || { date: date, revenue: 0, orders: 0 });
  }

  const paidOrderIds = {};
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].get('payment_status') === 'paid') paidOrderIds[orders[i].id] = true;
  }

  const items = e.app.findRecordsByFilter('order_items', '', '', 10000, 0);
  const productTotals = {};
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!paidOrderIds[item.get('order')]) continue;
    const key = String(item.get('product') || item.get('product_name'));
    if (!productTotals[key]) {
      productTotals[key] = { productId: String(item.get('product')), name: String(item.get('product_name')), units: 0, revenue: 0 };
    }
    productTotals[key].units += omaha.toInt(item.get('quantity'));
    productTotals[key].revenue += omaha.toInt(item.get('total'));
  }
  const topProducts = Object.keys(productTotals)
    .map(function (key) {
      return productTotals[key];
    })
    .sort(function (a, b) {
      return b.units - a.units;
    })
    .slice(0, 5);

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    if (!product.getBool('published')) continue;
    const stock = omaha.toInt(product.get('stock'));
    const variants = e.app.findRecordsByFilter('product_variants', 'product = {:id}', '', 100, 0, { id: product.id });
    if (variants.length > 0) {
      for (let v = 0; v < variants.length; v++) {
        const variantStock = omaha.toInt(variants[v].get('stock'));
        if (variantStock <= settings.lowStockThreshold) {
          const label = [variants[v].get('color'), variants[v].get('size')].filter(Boolean).join(' / ');
          lowStock.push({ id: variants[v].id, name: product.get('name'), stock: variantStock, type: 'variant', variantLabel: label });
        }
      }
    } else if (stock <= settings.lowStockThreshold) {
      lowStock.push({ id: product.id, name: product.get('name'), stock: stock, type: 'product' });
    }
  }

  const recentOrders = orders.slice(0, 8);
  const statusBreakdown = Object.keys(statusCounts).map(function (status) {
    return { status: status, count: statusCounts[status] };
  });

  return e.json(200, {
    totals: {
      revenue: revenue,
      orders: orders.length,
      customers: users.length,
      products: products.length,
      pendingOrders: pendingOrders,
      paidOrders: paidOrders,
    },
    salesByDay: salesByDay,
    recentOrders: recentOrders,
    topProducts: topProducts,
    lowStock: lowStock.slice(0, 8),
    statusBreakdown: statusBreakdown,
  });
});

// ---------------------------------------------------------------------------
// Admin: order status / refunds
// ---------------------------------------------------------------------------

routerAdd('POST', '/api/omaha/admin/orders/{id}/status', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  omaha.requireAdmin(e);
  const body = e.requestInfo().body || {};
  const status = omaha.text(body.status, 20);
  if (omaha.ALLOWED_ORDER_STATUSES.indexOf(status) === -1) {
    throw new BadRequestError('Unsupported order status.');
  }

  let order;
  try {
    order = e.app.findRecordById('orders', e.request.pathValue('id'));
  } catch (err) {
    throw new NotFoundError('Order not found.');
  }

  const previous = String(order.get('status'));
  if (previous === 'refunded') throw new BadRequestError('Refunded orders are closed.');

  e.app.runInTransaction((txApp) => {
    const fresh = txApp.findRecordById('orders', order.id);
    if (status === 'cancelled' && previous !== 'cancelled') {
      omaha.restoreStock(txApp, fresh);
    }
    fresh.set('status', status);
    if (typeof body.tracking_number === 'string') {
      fresh.set('tracking_number', omaha.text(body.tracking_number, 120));
    }
    if (typeof body.notes === 'string') {
      fresh.set('notes', omaha.text(body.notes, 2000));
    }
    txApp.save(fresh);
  });

  return e.json(200, e.app.findRecordById('orders', order.id));
});

routerAdd('POST', '/api/omaha/admin/orders/{id}/refund', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  omaha.requireAdmin(e);

  let order;
  try {
    order = e.app.findRecordById('orders', e.request.pathValue('id'));
  } catch (err) {
    throw new NotFoundError('Order not found.');
  }
  if (order.get('payment_status') === 'refunded') {
    return e.json(200, order);
  }
  if (order.get('payment_status') !== 'paid') {
    throw new BadRequestError('Only paid orders can be refunded.');
  }

  const reference = String(order.get('payment_reference'));
  let verification = { mode: 'manual', refunded_at: new Date().toISOString() };

  if (omaha.PAYMENT_CONFIGURED) {
    verification = omaha.refundMonnify(e.app, order);
  }

  e.app.runInTransaction((txApp) => {
    const fresh = txApp.findRecordById('orders', order.id);
    if (fresh.get('payment_status') === 'refunded') return;
    fresh.set('payment_status', 'refunded');
    fresh.set('status', 'refunded');
    omaha.restoreStock(txApp, fresh);
    txApp.save(fresh);

    const payment = omaha.findPayment(txApp, reference);
    if (payment) {
      payment.set('status', 'refunded');
      payment.set('verification', verification);
      txApp.save(payment);
    }
  });

  return e.json(200, e.app.findRecordById('orders', order.id));
});

// ---------------------------------------------------------------------------
// Admin: inventory adjustment
// ---------------------------------------------------------------------------

routerAdd('POST', '/api/omaha/admin/inventory/adjust', (e) => {
  const omaha = require(`${__hooks}/lib/omaha.js`);
  omaha.requireAdmin(e);
  const body = e.requestInfo().body || {};
  const productId = omaha.text(body.productId, 64);
  const variantId = omaha.text(body.variantId, 64);
  const adjustment = omaha.toInt(body.adjustment);
  const reason = omaha.text(body.reason, 300);
  if (!productId) throw new BadRequestError('A product is required.');
  if (adjustment === 0) throw new BadRequestError('Adjustment cannot be zero.');
  if (!reason) throw new BadRequestError('Please provide a reason for the adjustment.');

  e.app.runInTransaction((txApp) => {
    const product = txApp.findRecordById('products', productId);
    if (variantId) {
      const variant = txApp.findRecordById('product_variants', variantId);
      const next = omaha.toInt(variant.get('stock')) + adjustment;
      if (next < 0) throw new BadRequestError('Stock cannot go below zero.');
      variant.set('stock', next);
      txApp.save(variant);
    } else {
      const next = omaha.toInt(product.get('stock')) + adjustment;
      if (next < 0) throw new BadRequestError('Stock cannot go below zero.');
      product.set('stock', next);
      txApp.save(product);
    }
    omaha.logInventory(txApp, productId, variantId || null, adjustment, reason, e.auth ? e.auth.id : '');
  });

  return e.json(200, { ok: true });
});

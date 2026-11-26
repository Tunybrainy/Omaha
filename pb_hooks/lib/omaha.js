/**
 * Shared server-side commerce helpers for the Omaha PocketBase hooks.
 * Every price, stock check and payment transition in the store happens here,
 * never in the browser.
 */

const PB_PUBLIC_URL = ($os.getenv('PB_PUBLIC_URL') || 'http://127.0.0.1:8090').replace(/\/+$/, '');
const APP_ORIGIN = ($os.getenv('APP_ORIGIN') || 'http://127.0.0.1:5173').replace(/\/+$/, '');
const SECRET_KEY = $os.getenv('PAYSTACK_SECRET_KEY') || '';
const MOCK_MODE = $os.getenv('PAYSTACK_MOCK_MODE') === '1';
const MAX_LINE_QUANTITY = 20;
const MAX_CART_LINES = 40;

function toInt(value) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? n : 0;
}

function money(value) {
  return Math.max(0, Math.round(Number(value) || 0));
}

function text(value, max) {
  const s = typeof value === 'string' ? value.trim() : '';
  return s.slice(0, max || 2000);
}

function assert(condition, message) {
  if (!condition) throw new BadRequestError(message);
}

function findRecord(app, collection, id) {
  try {
    return app.findRecordById(collection, id);
  } catch (err) {
    throw new BadRequestError('One of the items in your bag is no longer available.');
  }
}

function getSettings(app) {
  let settings = null;
  try {
    settings = app.findFirstRecordByFilter('store_settings', "id != ''", {});
  } catch (err) {
    settings = null;
  }
  return {
    shippingFee: settings ? money(settings.get('shipping_fee')) : 350000,
    freeShippingThreshold: settings ? money(settings.get('free_shipping_threshold')) : 0,
    taxRate: settings ? Number(settings.get('tax_rate')) || 0 : 0,
    lowStockThreshold: settings ? toInt(settings.get('low_stock_threshold')) : 4,
    announcement: settings ? settings.get('announcement') : '',
  };
}

function fileUrl(collectionId, recordId, filename) {
  if (!filename) return '';
  return (
    PB_PUBLIC_URL +
    '/api/files/' +
    collectionId +
    '/' +
    recordId +
    '/' +
    encodeURIComponent(filename)
  );
}

function primaryImage(product) {
  const images = product.get('images');
  if (!images || !images.length) return '';
  return fileUrl(product.collection().id, product.id, images[0]);
}

function effectivePrice(product) {
  const price = money(product.get('price'));
  const discount = money(product.get('discount_price'));
  return discount > 0 && discount < price ? discount : price;
}

function isPublished(product) {
  return product.getBool('published') === true;
}

/** Validate and normalise a requested cart line against the database. */
function normalizeLine(app, raw) {
  const productId = text(raw && raw.productId, 64);
  const variantId = raw && raw.variantId ? text(raw.variantId, 64) : '';
  const quantity = toInt(raw && raw.quantity);
  assert(productId, 'A bag in your cart is missing its product.');
  assert(quantity >= 1, 'Quantities must be at least 1.');
  assert(quantity <= MAX_LINE_QUANTITY, 'Please contact us for orders above ' + MAX_LINE_QUANTITY + ' pieces.');

  const product = findRecord(app, 'products', productId);
  assert(isPublished(product), '“' + product.get('name') + '” is no longer available.');

  let variant = null;
  let stock = toInt(product.get('stock'));
  let unitPrice = effectivePrice(product);
  let variantLabel = '';

  if (variantId) {
    variant = findRecord(app, 'product_variants', variantId);
    assert(String(variant.get('product')) === String(product.id), 'That colour is no longer available.');
    assert(variant.getBool('active') !== false, 'That variation is no longer available.');
    const override = money(variant.get('price_override'));
    if (override > 0) unitPrice = override;
    stock = toInt(variant.get('stock'));
    const parts = [];
    if (variant.get('color')) parts.push(String(variant.get('color')));
    if (variant.get('size')) parts.push(String(variant.get('size')));
    variantLabel = parts.join(' · ');
  }

  assert(stock > 0, '“' + product.get('name') + '” is sold out.');
  assert(stock >= quantity, 'Only ' + stock + ' of “' + product.get('name') + '” remain.');

  return {
    productId: String(product.id),
    variantId: variant ? String(variant.id) : null,
    product,
    variant,
    quantity,
    unitPrice,
    stock,
    name: String(product.get('name')),
    sku: String((variant && variant.get('sku')) || product.get('sku') || ''),
    image: primaryImage(product),
    variantLabel,
    collectionId: product.collection().id,
  };
}

function findCoupon(app, code) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return null;
  let coupon = null;
  try {
    coupon = app.findFirstRecordByFilter('coupons', 'code = {:code}', { code: normalized });
  } catch (err) {
    return null;
  }
  if (!coupon || !coupon.getBool('active')) return null;
  const expires = coupon.get('expires_at');
  if (expires && String(expires) < new Date().toISOString()) return null;
  const limit = toInt(coupon.get('usage_limit'));
  if (limit > 0 && toInt(coupon.get('used_count')) >= limit) return null;
  return coupon;
}

function discountFor(coupon, subtotal) {
  if (!coupon) return 0;
  const min = money(coupon.get('min_purchase'));
  if (min > 0 && subtotal < min) return 0;
  let discount = 0;
  if (coupon.get('type') === 'percent') {
    discount = Math.round((subtotal * Number(coupon.get('value'))) / 100);
  } else {
    discount = money(coupon.get('value'));
  }
  const cap = money(coupon.get('max_discount'));
  if (cap > 0) discount = Math.min(discount, cap);
  return Math.min(discount, subtotal);
}

/** Server-authoritative cart pricing. */
function priceCart(app, rawItems, couponCode) {
  assert(Array.isArray(rawItems) && rawItems.length > 0, 'Your bag is empty.');
  assert(rawItems.length <= MAX_CART_LINES, 'Your bag contains too many items.');

  const settings = getSettings(app);
  const lines = [];
  let subtotal = 0;

  for (let i = 0; i < rawItems.length; i++) {
    const line = normalizeLine(app, rawItems[i]);
    const existing = lines.filter(function (l) {
      return l.productId === line.productId && l.variantId === line.variantId;
    })[0];
    if (existing) {
      existing.quantity += line.quantity;
      assert(existing.quantity <= line.stock, 'Only ' + line.stock + ' of “' + line.name + '” remain.');
      existing.lineTotal = existing.quantity * existing.unitPrice;
      subtotal += line.unitPrice * line.quantity;
      continue;
    }
    line.lineTotal = line.unitPrice * line.quantity;
    subtotal += line.lineTotal;
    lines.push(line);
  }

  const coupon = findCoupon(app, couponCode);
  const discount = discountFor(coupon, subtotal);
  const shippingFee =
    settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.shippingFee;
  const tax = Math.round(Math.max(0, subtotal - discount) * settings.taxRate);
  const total = Math.max(0, subtotal - discount + shippingFee + tax);

  return {
    lines,
    subtotal,
    discount,
    shippingFee,
    tax,
    total,
    coupon,
    settings,
    freeShippingThreshold: settings.freeShippingThreshold,
    shippingFeeStandard: settings.shippingFee,
  };
}

function serializePricing(priced) {
  return {
    items: priced.lines.map(function (line) {
      return {
        productId: line.productId,
        variantId: line.variantId,
        name: line.name,
        image: line.image,
        variantLabel: line.variantLabel,
        unitPrice: line.unitPrice,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
        maxQuantity: line.stock,
      };
    }),
    pricing: {
      subtotal: priced.subtotal,
      shippingFee: priced.shippingFee,
      discount: priced.discount,
      tax: priced.tax,
      total: priced.total,
      freeShippingThreshold: priced.freeShippingThreshold,
      shippingFeeStandard: priced.shippingFeeStandard,
    },
    coupon: priced.coupon
      ? {
          code: String(priced.coupon.get('code')),
          description:
            priced.coupon.get('type') === 'percent'
              ? priced.coupon.get('value') + '% off'
              : '₦' + Math.round(Number(priced.coupon.get('value')) / 100).toLocaleString('en-NG') + ' off',
        }
      : null,
  };
}

function validateCustomer(customer) {
  const name = text(customer && customer.name, 160);
  const email = text(customer && customer.email, 254).toLowerCase();
  const phone = text(customer && customer.phone, 40);
  assert(name.length >= 2, 'Please enter your full name.');
  assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Please enter a valid email address.');
  assert(phone.replace(/[^0-9]/g, '').length >= 7, 'Please enter a valid phone number.');
  return { name: name, email: email, phone: phone };
}

function validateAddress(address) {
  const required = [
    ['recipient_name', 'recipient name'],
    ['phone', 'phone number'],
    ['address', 'street address'],
    ['city', 'city'],
    ['state', 'state'],
  ];
  const out = {};
  for (let i = 0; i < required.length; i++) {
    const key = required[i][0];
    const value = text(address && address[key], 400);
    assert(value.length > 1, 'Please provide a valid ' + required[i][1] + '.');
    out[key] = value;
  }
  out.country = text((address && address.country) || 'Nigeria', 120) || 'Nigeria';
  out.postal_code = text(address && address.postal_code, 20);
  out.instructions = text(address && address.instructions, 400);
  return out;
}

function generateOrderNumber() {
  return 'OMH-' + $security.randomStringWithAlphabet(6, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
}

function generateReference(orderNumber) {
  return orderNumber + '-' + $security.randomStringWithAlphabet(6, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
}

function createPaymentRecord(app, order, status) {
  const payments = app.findCollectionByNameOrId('payments');
  const record = new Record(payments);
  record.set('order', order.id);
  record.set('provider', 'paystack');
  record.set('reference', order.get('payment_reference'));
  record.set('amount', order.get('total'));
  record.set('status', status);
  record.set('transaction_date', new Date().toISOString());
  app.save(record);
  return record;
}

function findPayment(app, reference) {
  try {
    return app.findFirstRecordByFilter('payments', 'reference = {:reference}', { reference: reference });
  } catch (err) {
    return null;
  }
}

function restoreStock(app, order) {
  const items = app.findRecordsByFilter('order_items', 'order = {:order}', '', 0, 0, { order: order.id });
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const quantity = toInt(item.get('quantity'));
    const variantId = item.get('variant');
    const productId = item.get('product');
    if (variantId) {
      try {
        const variant = app.findRecordById('product_variants', variantId);
        variant.set('stock', toInt(variant.get('stock')) + quantity);
        app.save(variant);
      } catch (err) {
        // Variant was deleted; nothing to restore.
      }
    }
    if (productId) {
      try {
        const product = app.findRecordById('products', productId);
        product.set('stock', toInt(product.get('stock')) + quantity);
        app.save(product);
      } catch (err) {
        // Product was deleted; nothing to restore.
      }
    }
  }
}

function logInventory(app, productId, variantId, adjustment, reason, adminId) {
  const collection = app.findCollectionByNameOrId('inventory_logs');
  const log = new Record(collection);
  if (productId) log.set('product', productId);
  if (variantId) log.set('variant', variantId);
  log.set('adjustment', adjustment);
  log.set('reason', reason);
  if (adminId) log.set('admin', adminId);
  app.save(log);
}

function paystackRequest(method, path, body) {
  const res = $http.send({
    url: 'https://api.paystack.co' + path,
    method: method,
    headers: {
      Authorization: 'Bearer ' + SECRET_KEY,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : '',
    timeout: 20,
  });
  let json = null;
  try {
    json = res.json;
  } catch (err) {
    json = null;
  }
  return { status: res.statusCode, body: json };
}

const ALLOWED_ORDER_STATUSES = ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

/** Start a Paystack transaction for a saved order. Mock mode is explicit. */
function initializePaystack(order) {
  const reference = order.get('payment_reference');
  const callbackUrl = (
    $os.getenv('PAYSTACK_CALLBACK_URL') || APP_ORIGIN + '/checkout/callback'
  ).replace(/\/+$/, '');

  if (!SECRET_KEY) {
    if (!MOCK_MODE) {
      throw new BadRequestError(
        'Card payments are not configured yet. Please contact us to complete this order.',
      );
    }
    return {
      provider: 'paystack',
      reference: reference,
      authorizationUrl:
        APP_ORIGIN + '/checkout/callback?reference=' + encodeURIComponent(reference) + '&mock=1',
      accessCode: '',
      mock: true,
    };
  }

  const res = paystackRequest('POST', '/transaction/initialize', {
    email: order.get('customer_email'),
    amount: order.get('total'),
    currency: 'NGN',
    reference: reference,
    callback_url: callbackUrl,
    metadata: { order_number: order.get('order_number'), order_id: order.id },
  });

  if (res.status < 200 || res.status >= 300 || !res.body || !res.body.status) {
    throw new BadRequestError(
      'We could not start the card payment. Please try again or contact us to complete this order.',
    );
  }

  return {
    provider: 'paystack',
    reference: reference,
    authorizationUrl: res.body.data.authorization_url,
    accessCode: res.body.data.access_code,
    mock: false,
  };
}

function markOrderPaid(app, order, verification, reference) {
  const paidAt = new Date().toISOString();

  app.runInTransaction((txApp) => {
    const fresh = txApp.findRecordById('orders', order.id);
    if (fresh.get('payment_status') === 'paid') return;

    fresh.set('payment_status', 'paid');
    fresh.set('paid_at', paidAt);
    if (fresh.get('status') === 'pending') fresh.set('status', 'confirmed');
    txApp.save(fresh);

    const payment = findPayment(txApp, reference);
    if (payment) {
      payment.set('status', 'paid');
      payment.set('transaction_date', paidAt);
      payment.set('verification', verification);
      txApp.save(payment);
    } else {
      createPaymentRecord(txApp, fresh, 'paid');
    }
  });
}

function markOrderFailed(app, order, verification, reference) {
  app.runInTransaction((txApp) => {
    const fresh = txApp.findRecordById('orders', order.id);
    if (fresh.get('payment_status') === 'paid') return;
    fresh.set('payment_status', 'failed');
    if (fresh.get('status') !== 'cancelled') {
      fresh.set('status', 'cancelled');
      restoreStock(txApp, fresh);
    }
    txApp.save(fresh);

    const payment = findPayment(txApp, reference);
    if (payment) {
      payment.set('status', 'failed');
      payment.set('verification', verification);
      txApp.save(payment);
    }
  });
}

function requireAdmin(e) {
  if (!e.auth) throw new UnauthorizedError('Please sign in.');
  if (e.hasSuperuserAuth && e.hasSuperuserAuth()) return;
  if (e.auth.get('role') !== 'admin') throw new ForbiddenError('Administrator access is required.');
}

module.exports = {
  APP_ORIGIN: APP_ORIGIN,
  SECRET_KEY: SECRET_KEY,
  MOCK_MODE: MOCK_MODE,
  toInt: toInt,
  money: money,
  text: text,
  assert: assert,
  getSettings: getSettings,
  normalizeLine: normalizeLine,
  priceCart: priceCart,
  serializePricing: serializePricing,
  validateCustomer: validateCustomer,
  validateAddress: validateAddress,
  generateOrderNumber: generateOrderNumber,
  generateReference: generateReference,
  createPaymentRecord: createPaymentRecord,
  findPayment: findPayment,
  restoreStock: restoreStock,
  logInventory: logInventory,
  paystackRequest: paystackRequest,
  requireAdmin: requireAdmin,
  primaryImage: primaryImage,
  effectivePrice: effectivePrice,
  initializePaystack: initializePaystack,
  markOrderPaid: markOrderPaid,
  markOrderFailed: markOrderFailed,
  ALLOWED_ORDER_STATUSES: ALLOWED_ORDER_STATUSES,
};

/**
 * Seed the Omaha store with realistic development data.
 *
 * Usage: npm run seed            (skips if products already exist)
 *        npm run seed -- --force (re-creates demo records)
 *
 * Requires PocketBase running and superuser credentials. This is development
 * seed data, clearly separated from any production content.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const BASE = (process.env.PB_URL || 'http://127.0.0.1:8090').replace(/\/+$/, '');
const SUPER_EMAIL = process.env.PB_SUPERUSER_EMAIL || 'admin@omaha.test';
const SUPER_PASS = process.env.PB_SUPERUSER_PASSWORD || 'OmahaAdmin123!';
const FORCE = process.argv.includes('--force');

let token = '';

async function api(pathname, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = token;
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(BASE + pathname, {
    method: options.method || 'GET',
    headers,
    body:
      options.body instanceof FormData || typeof options.body === 'string'
        ? options.body
        : options.body
          ? JSON.stringify(options.body)
          : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`${options.method || 'GET'} ${pathname} failed (${res.status}): ${text.slice(0, 500)}`);
  }
  return json;
}

async function login() {
  const data = await api('/api/collections/_superusers/auth-with-password', {
    method: 'POST',
    body: { identity: SUPER_EMAIL, password: SUPER_PASS },
  });
  token = data.token;
}

async function upsert(collection, filter, payload, form) {
  const list = await api(
    `/api/collections/${collection}/records?perPage=1&filter=${encodeURIComponent(filter)}`,
  );
  if (list.items && list.items.length > 0) {
    return list.items[0];
  }
  return api(`/api/collections/${collection}/records`, {
    method: 'POST',
    body: form || payload,
  });
}

const categories = [
  { name: 'Totes', slug: 'totes', description: 'Roomy, structured carryalls for the working day.', featured: true, sort_order: 1 },
  { name: 'Shoulder Bags', slug: 'shoulder-bags', description: 'Soft silhouettes that sit close to the body.', featured: true, sort_order: 2 },
  { name: 'Backpacks', slug: 'backpacks', description: 'Hands-free bags built for long days and longer trips.', featured: false, sort_order: 3 },
  { name: 'Crossbody', slug: 'crossbody', description: 'Small, considered pieces for the essentials.', featured: true, sort_order: 4 },
  { name: 'Travel', slug: 'travel', description: 'Weekenders and cabin bags made to go the distance.', featured: true, sort_order: 5 },
  { name: 'Small Goods', slug: 'small-goods', description: 'Wallets, cardholders and quiet everyday luxuries.', featured: false, sort_order: 6 },
];

const products = [
  {
    name: 'The Atelier Tote',
    slug: 'atelier-tote',
    category: 'totes',
    price: 28500000,
    discount_price: 0,
    sku: 'OMH-TOTE-01',
    image: 'tote-noir.jpg',
    short: 'A structured, unlined tote in vegetable-tanned leather.',
    description:
      'Our founding piece. Cut from a single hide of vegetable-tanned leather and finished by hand, the Atelier Tote holds its shape without hardware or lining. The open top, twin top handles and slim detachable strap make it as at home in a boardroom as it is on a Saturday market run.',
    colors: ['Noir', 'Cognac'],
    stock: 10,
    featured: true,
    best_seller: true,
    tags: ['new', 'tote', 'leather'],
    specs: [
      { label: 'Material', value: 'Vegetable-tanned full-grain leather' },
      { label: 'Dimensions', value: '34 × 28 × 14 cm' },
      { label: 'Strap', value: 'Detachable, adjustable 90–120 cm' },
      { label: 'Made in', value: 'Lagos, Nigeria' },
    ],
  },
  {
    name: 'The Meridian Shoulder',
    slug: 'meridian-shoulder',
    category: 'shoulder-bags',
    price: 24800000,
    discount_price: 21000000,
    sku: 'OMH-SHLD-02',
    image: 'shoulder-cognac.jpg',
    short: 'A slouchy shoulder bag with a magnetic flap and hand-stitched edge.',
    description:
      'The Meridian is cut to slouch. Soft cognac leather folds into a curved profile that sits comfortably under the arm, closed with a discreet magnetic flap. Its suede-lined interior has a single zip pocket — enough structure for what matters, and nothing more.',
    colors: ['Cognac', 'Espresso'],
    stock: 8,
    featured: true,
    best_seller: false,
    tags: ['shoulder', 'leather', 'bestseller'],
    specs: [
      { label: 'Material', value: 'Softened full-grain leather' },
      { label: 'Dimensions', value: '30 × 22 × 10 cm' },
      { label: 'Lining', value: 'Natural suede' },
      { label: 'Made in', value: 'Lagos, Nigeria' },
    ],
  },
  {
    name: 'The Field Backpack',
    slug: 'field-backpack',
    category: 'backpacks',
    price: 19500000,
    discount_price: 0,
    sku: 'OMH-BACK-03',
    image: 'backpack-olive.jpg',
    short: 'Waxed canvas and bridle leather, built for the everyday commute.',
    description:
      'A quiet workhorse. Waxed olive canvas is reinforced with bridle-leather straps and solid brass hardware, with a padded sleeve for a 14-inch laptop and a front pocket for the rest. Over time the canvas softens and takes on the shape of your days.',
    colors: ['Olive'],
    stock: 12,
    featured: false,
    best_seller: true,
    tags: ['backpack', 'canvas', 'commute'],
    specs: [
      { label: 'Material', value: 'Waxed cotton canvas, bridle leather' },
      { label: 'Dimensions', value: '42 × 30 × 14 cm' },
      { label: 'Laptop', value: 'Fits up to 14 inches' },
      { label: 'Hardware', value: 'Solid brass' },
    ],
  },
  {
    name: 'The Raffia Crossbody',
    slug: 'raffia-crossbody',
    category: 'crossbody',
    price: 13200000,
    discount_price: 0,
    sku: 'OMH-CROSS-04',
    image: 'crossbody-raffia.jpg',
    short: 'Hand-woven raffia with a slim leather strap.',
    description:
      'Woven by hand from natural raffia and trimmed in smooth sand leather, this small crossbody is made for warm evenings and light days. Each weave carries the slight irregularity of the hand that made it.',
    colors: ['Natural'],
    stock: 14,
    featured: false,
    best_seller: false,
    tags: ['crossbody', 'raffia', 'summer'],
    specs: [
      { label: 'Material', value: 'Hand-woven raffia, cowhide trim' },
      { label: 'Dimensions', value: '20 × 16 × 7 cm' },
      { label: 'Strap', value: 'Adjustable 100–125 cm' },
      { label: 'Made in', value: 'Lagos, Nigeria' },
    ],
  },
  {
    name: 'The Cacao Bifold Wallet',
    slug: 'cacao-bifold-wallet',
    category: 'small-goods',
    price: 6400000,
    discount_price: 0,
    sku: 'OMH-WALL-05',
    image: 'wallet-cacao.jpg',
    short: 'A slim bifold in hand-dyed cacao leather.',
    description:
      'Six card slots, two note compartments and a hidden coin pocket, folded from a single piece of hand-dyed leather. The Cacao Wallet is saddle-stitched at the edges so it can be repaired rather than replaced.',
    colors: ['Cacao', 'Noir'],
    stock: 24,
    featured: false,
    best_seller: true,
    tags: ['wallet', 'small-goods', 'gift'],
    specs: [
      { label: 'Material', value: 'Vegetable-tanned calf leather' },
      { label: 'Dimensions', value: '11 × 9 cm folded' },
      { label: 'Cards', value: '6 slots, 2 note compartments' },
      { label: 'Stitching', value: 'Hand saddle-stitched' },
    ],
  },
  {
    name: 'The Voyage Weekender',
    slug: 'voyage-weekender',
    category: 'travel',
    price: 34000000,
    discount_price: 0,
    sku: 'OMH-TRAV-06',
    image: 'duffle-cream.jpg',
    short: 'A canvas and leather holdall for two nights away.',
    description:
      'Built around a rigid base and rolled leather handles, the Voyage holds a long weekend with room to spare. The cream canvas is coated against rain; the tan leather trim darkens honestly with use.',
    colors: ['Cream / Tan'],
    stock: 6,
    featured: true,
    best_seller: false,
    tags: ['travel', 'weekender', 'new'],
    specs: [
      { label: 'Material', value: 'Coated canvas, vegetable-tanned leather' },
      { label: 'Dimensions', value: '52 × 30 × 26 cm' },
      { label: 'Capacity', value: '38 litres' },
      { label: 'Base', value: 'Reinforced leather' },
    ],
  },
  {
    name: 'The Camera Crossbody',
    slug: 'camera-crossbody',
    category: 'crossbody',
    price: 15800000,
    discount_price: 13800000,
    sku: 'OMH-CROSS-07',
    image: 'crossbody-noir.jpg',
    short: 'A compact zip-top bag with an adjustable webbing strap.',
    description:
      'Designed around a camera body but useful for everything else. Black pebbled leather, a wide zip opening and a soft cotton webbing strap that stays put. Small on the outside, surprisingly generous within.',
    colors: ['Noir'],
    stock: 9,
    featured: false,
    best_seller: true,
    tags: ['crossbody', 'everyday', 'sale'],
    specs: [
      { label: 'Material', value: 'Pebbled calf leather' },
      { label: 'Dimensions', value: '24 × 16 × 8 cm' },
      { label: 'Strap', value: 'Cotton webbing, adjustable' },
      { label: 'Closure', value: 'Solid brass zip' },
    ],
  },
  {
    name: 'The Folded Hobo',
    slug: 'folded-hobo',
    category: 'shoulder-bags',
    price: 27200000,
    discount_price: 0,
    sku: 'OMH-SHLD-08',
    image: 'hobo-ivory.jpg',
    short: 'An unstructured ivory hobo with a soft, folded profile.',
    description:
      'The Folded Hobo began as an offcut experiment and became a house favourite. Tumbled ivory leather is folded rather than cut to shape, giving it a soft, collapsing silhouette and a suede interior with one slip pocket.',
    colors: ['Ivory', 'Stone'],
    stock: 5,
    featured: true,
    best_seller: false,
    tags: ['shoulder', 'hobo', 'leather'],
    specs: [
      { label: 'Material', value: 'Tumbled full-grain leather' },
      { label: 'Dimensions', value: '36 × 26 × 12 cm' },
      { label: 'Lining', value: 'Suede' },
      { label: 'Made in', value: 'Lagos, Nigeria' },
    ],
  },
  {
    name: 'The Slim Cardholder',
    slug: 'slim-cardholder',
    category: 'small-goods',
    price: 3800000,
    discount_price: 0,
    sku: 'OMH-CARD-09',
    image: 'wallet-cacao.jpg',
    short: 'Four card slots, one central pocket, no bulk.',
    description:
      'A pared-back cardholder for people who carry less. Four card slots and a central pocket for folded notes, cut from the same cacao leather as our bifold and finished with a single line of hand stitching.',
    colors: ['Cacao'],
    stock: 30,
    featured: false,
    best_seller: false,
    tags: ['cardholder', 'small-goods', 'gift'],
    specs: [
      { label: 'Material', value: 'Vegetable-tanned calf leather' },
      { label: 'Dimensions', value: '10 × 7.5 cm' },
      { label: 'Cards', value: '4 slots' },
      { label: 'Stitching', value: 'Hand saddle-stitched' },
    ],
  },
  {
    name: 'The Woven Bucket',
    slug: 'woven-bucket',
    category: 'shoulder-bags',
    price: 14800000,
    discount_price: 12900000,
    sku: 'OMH-SHLD-10',
    image: 'crossbody-raffia.jpg',
    short: 'A softly structured bucket bag woven from natural raffia.',
    description:
      'With a drawstring closure and a leather base, the Woven Bucket keeps its shape while staying light enough for all-day wear. The natural fibre is left untreated so it will lighten and soften with the seasons.',
    colors: ['Natural'],
    stock: 7,
    featured: false,
    best_seller: false,
    tags: ['shoulder', 'raffia', 'sale'],
    specs: [
      { label: 'Material', value: 'Natural raffia, leather base' },
      { label: 'Dimensions', value: '24 × 24 × 15 cm' },
      { label: 'Closure', value: 'Leather drawstring' },
      { label: 'Made in', value: 'Lagos, Nigeria' },
    ],
  },
  {
    name: 'The Weekender Mini',
    slug: 'weekender-mini',
    category: 'travel',
    price: 22600000,
    discount_price: 0,
    sku: 'OMH-TRAV-11',
    image: 'duffle-cream.jpg',
    short: 'A cabin-sized version of our canvas holdall.',
    description:
      'Everything we love about the Voyage, scaled for a single night or the overhead locker. Same coated canvas, same leather base, same rolled handles — a little smaller, a little lighter.',
    colors: ['Cream / Tan'],
    stock: 10,
    featured: false,
    best_seller: false,
    tags: ['travel', 'cabin', 'canvas'],
    specs: [
      { label: 'Material', value: 'Coated canvas, vegetable-tanned leather' },
      { label: 'Dimensions', value: '40 × 24 × 20 cm' },
      { label: 'Capacity', value: '19 litres' },
      { label: 'Base', value: 'Reinforced leather' },
    ],
  },
  {
    name: 'The City Backpack',
    slug: 'city-backpack',
    category: 'backpacks',
    price: 17500000,
    discount_price: 0,
    sku: 'OMH-BACK-12',
    image: 'backpack-olive.jpg',
    short: 'A compact backpack in olive canvas with a leather base.',
    description:
      'A smaller sibling to the Field Backpack, cut for short commutes and long walks. One internal sleeve, one external pocket, and a leather base that takes the wear so the canvas does not have to.',
    colors: ['Olive'],
    stock: 11,
    featured: false,
    best_seller: false,
    tags: ['backpack', 'canvas', 'commute'],
    specs: [
      { label: 'Material', value: 'Waxed cotton canvas, leather base' },
      { label: 'Dimensions', value: '36 × 26 × 12 cm' },
      { label: 'Laptop', value: 'Fits up to 13 inches' },
      { label: 'Hardware', value: 'Solid brass' },
    ],
  },
];

async function main() {
  console.log(`Seeding ${BASE}`);
  await login();

  const existing = await api('/api/collections/products/records?perPage=1');
  if (existing.totalItems > 0 && !FORCE) {
    console.log(`Products already exist (${existing.totalItems}); filling in any missing demo records.`);
  }

  // Categories
  const categoryIds = {};
  for (const category of categories) {
    const record = await upsert('categories', `slug="${category.slug}"`, category);
    categoryIds[category.slug] = record.id;
    console.log(`category: ${category.name}`);
  }

  // Customers
  const customers = [
    { email: 'ada@omahabags.test', name: 'Ada Okonkwo', phone: '+2348021110001' },
    { email: 'tunde@omahabags.test', name: 'Tunde Balogun', phone: '+2348021110002' },
    { email: 'zara@omahabags.test', name: 'Zara Musa', phone: '+2348021110003' },
  ];
  const customerIds = {};
  for (const customer of customers) {
    const existingUser = await api(
      `/api/collections/users/records?perPage=1&filter=${encodeURIComponent(`email="${customer.email}"`)}`,
    );
    if (existingUser.items.length) {
      customerIds[customer.email] = existingUser.items[0].id;
      continue;
    }
    const record = await api('/api/collections/users/records', {
      method: 'POST',
      body: {
        email: customer.email,
        password: 'Customer123!',
        passwordConfirm: 'Customer123!',
        name: customer.name,
        phone: customer.phone,
        role: 'customer',
        verified: true,
      },
    });
    customerIds[customer.email] = record.id;
    console.log(`customer: ${customer.name}`);
  }

  // Store admin (for the in-app admin dashboard)
  const adminEmail = 'admin@omaha.test';
  const adminLookup = await api(
    `/api/collections/users/records?perPage=1&filter=${encodeURIComponent(`email="${adminEmail}"`)}`,
  );
  let adminId = adminLookup.items.length ? adminLookup.items[0].id : '';
  if (!adminId) {
    const admin = await api('/api/collections/users/records', {
      method: 'POST',
      body: {
        email: adminEmail,
        password: 'OmahaAdmin123!',
        passwordConfirm: 'OmahaAdmin123!',
        name: 'Store Admin',
        phone: '+2348021110000',
        role: 'admin',
        verified: true,
      },
    });
    adminId = admin.id;
    console.log('admin user: Store Admin');
  }

  // Products + variants
  const productRefs = {};
  for (const item of products) {
    const productLookup = await api(
      `/api/collections/products/records?perPage=1&filter=${encodeURIComponent(`slug="${item.slug}"`)}`,
    );
    let record = productLookup.items[0];

    if (!record) {
      const form = new FormData();
      form.append('name', item.name);
      form.append('slug', item.slug);
      form.append('short_description', item.short);
      form.append('description', item.description);
      form.append('category', categoryIds[item.category]);
      form.append('price', String(item.price));
      form.append('discount_price', String(item.discount_price));
      form.append('sku', item.sku);
      form.append('tags', JSON.stringify(item.tags));
      form.append('colors', JSON.stringify(item.colors));
      form.append('sizes', JSON.stringify(['One size']));
      form.append('specifications', JSON.stringify(item.specs));
      form.append('featured', String(item.featured));
      form.append('best_seller', String(item.best_seller));
      form.append('published', 'true');
      form.append('stock', String(item.stock));
      form.append('seo_title', `${item.name} — OMAHA`);
      form.append('seo_description', item.short);

      const imagePath = path.join(root, 'seed-assets', item.image);
      if (fs.existsSync(imagePath)) {
        const buffer = fs.readFileSync(imagePath);
        form.append('images', new Blob([buffer], { type: 'image/jpeg' }), item.image);
      }

      record = await api('/api/collections/products/records', { method: 'POST', body: form });
      console.log(`product: ${item.name}`);
    }
    productRefs[item.slug] = record;
  }

  // Variants — one per colour, stock split evenly across colours.
  for (const item of products) {
    const product = productRefs[item.slug];
    const existingVariants = await api(
      `/api/collections/product_variants/records?perPage=50&filter=${encodeURIComponent(`product="${product.id}"`)}`,
    );
    if (existingVariants.totalItems > 0) continue;

    const perColour = Math.max(1, Math.floor(item.stock / item.colors.length));
    let total = 0;
    for (let index = 0; index < item.colors.length; index++) {
      const color = item.colors[index];
      const stock = perColour;
      total += stock;
      await api('/api/collections/product_variants/records', {
        method: 'POST',
        body: {
          product: product.id,
          color,
          size: 'One size',
          sku: `${item.sku}-${color.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase()}`,
          price_override: 0,
          stock,
          active: true,
        },
      });
    }
    await api(`/api/collections/products/records/${product.id}`, {
      method: 'PATCH',
      body: { stock: total },
    });
    product.stock = total;
  }

  // Coupons
  const coupons = [
    {
      code: 'WELCOME10',
      type: 'percent',
      value: 10,
      min_purchase: 15000000,
      max_discount: 3000000,
      usage_limit: 500,
      used_count: 12,
      active: true,
    },
    {
      code: 'STUDIO25',
      type: 'fixed',
      value: 2500000,
      min_purchase: 20000000,
      max_discount: 0,
      usage_limit: 100,
      used_count: 3,
      active: true,
    },
  ];
  for (const coupon of coupons) {
    await upsert('coupons', `code="${coupon.code}"`, coupon);
  }

  // Address for Ada
  const ada = customerIds['ada@omahabags.test'];
  const addressLookup = await api(
    `/api/collections/addresses/records?perPage=1&filter=${encodeURIComponent(`user="${ada}"`)}`,
  );
  if (!addressLookup.items.length) {
    await api('/api/collections/addresses/records', {
      method: 'POST',
      body: {
        user: ada,
        recipient_name: 'Ada Okonkwo',
        phone: '+2348021110001',
        address: '7B Bourdillon Road, Ikoyi',
        city: 'Lagos',
        state: 'Lagos',
        country: 'Nigeria',
        postal_code: '101233',
        instructions: 'Call on arrival — the gate is on the left.',
        is_default: true,
      },
    });
  }

  // Reviews
  const reviewSeed = [
    { product: 'atelier-tote', user: 'ada@omahabags.test', rating: 5, title: 'Worth every naira', content: 'The leather is extraordinary and it holds its shape beautifully. Three months in and it looks better than the day it arrived.' },
    { product: 'atelier-tote', user: 'tunde@omahabags.test', rating: 4, title: 'Beautifully made', content: 'Slightly larger than I expected, which turned out to be a good thing. The detachable strap is genuinely useful.' },
    { product: 'field-backpack', user: 'zara@omahabags.test', rating: 5, title: 'My everyday bag', content: 'Fits my laptop, lunch and a change of shoes. The canvas has started to soften exactly as promised.' },
    { product: 'cacao-bifold-wallet', user: 'ada@omahabags.test', rating: 5, title: 'Perfect size', content: 'Slim, beautifully stitched and the colour is even richer in person.' },
  ];
  for (const review of reviewSeed) {
    const product = productRefs[review.product];
    const existingReview = await api(
      `/api/collections/reviews/records?perPage=1&filter=${encodeURIComponent(`product="${product.id}" && user="${customerIds[review.user]}"`)}`,
    );
    if (existingReview.items.length) continue;
    try {
      const record = await api('/api/collections/reviews/records', {
        method: 'POST',
        body: {
          user: customerIds[review.user],
          product: product.id,
          rating: review.rating,
          title: review.title,
          content: review.content,
          status: 'approved',
          verified_purchase: true,
          author_name: customers.find((c) => c.email === review.user)?.name || 'Customer',
        },
      });
      if (record.status !== 'approved') {
        await api(`/api/collections/reviews/records/${record.id}`, {
          method: 'PATCH',
          body: { status: 'approved' },
        });
      }
    } catch (error) {
      console.log(`review skipped: ${error.message.slice(0, 120)}`);
    }
  }

  // Newsletter
  for (const email of ['ada@omahabags.test', 'tunde@omahabags.test', 'reader@example.com']) {
    const existingSub = await api(
      `/api/collections/newsletter_subscribers/records?perPage=1&filter=${encodeURIComponent(`email="${email}"`)}`,
    );
    if (!existingSub.items.length) {
      await api('/api/collections/newsletter_subscribers/records', {
        method: 'POST',
        body: { email, status: 'subscribed' },
      });
    }
  }

  // Sample orders
  const orderSeed = [
    {
      number: 'OMH-SEED01',
      customer: customers[0],
      userId: customerIds[customers[0].email],
      status: 'delivered',
      payment: 'paid',
      daysAgo: 12,
      items: [{ slug: 'atelier-tote', variantColor: 'Noir', quantity: 1 }],
    },
    {
      number: 'OMH-SEED02',
      customer: customers[1],
      userId: customerIds[customers[1].email],
      status: 'shipped',
      payment: 'paid',
      daysAgo: 5,
      items: [
        { slug: 'field-backpack', variantColor: 'Olive', quantity: 1 },
        { slug: 'cacao-bifold-wallet', variantColor: 'Cacao', quantity: 2 },
      ],
    },
    {
      number: 'OMH-SEED03',
      customer: customers[2],
      userId: customerIds[customers[2].email],
      status: 'pending',
      payment: 'pending',
      daysAgo: 0,
      items: [{ slug: 'camera-crossbody', variantColor: 'Noir', quantity: 1 }],
    },
    {
      number: 'OMH-SEED04',
      customer: { email: 'guest@example.com', name: 'Chidi Eze', phone: '+2348021110009' },
      userId: '',
      status: 'processing',
      payment: 'paid',
      daysAgo: 2,
      items: [{ slug: 'voyage-weekender', variantColor: 'Cream / Tan', quantity: 1 }],
    },
  ];

  for (const seed of orderSeed) {
    const lookup = await api(
      `/api/collections/orders/records?perPage=1&filter=${encodeURIComponent(`order_number="${seed.number}"`)}`,
    );
    if (lookup.items.length) continue;

    let subtotal = 0;
    const lines = [];
    for (const line of seed.items) {
      const product = productRefs[line.slug];
      const productItem = products.find((p) => p.slug === line.slug);
      const variantList = await api(
        `/api/collections/product_variants/records?perPage=10&filter=${encodeURIComponent(`product="${product.id}" && color="${line.variantColor}"`)}`,
      );
      const variant = variantList.items[0];
      const unitPrice = product.discount_price > 0 ? product.discount_price : product.price;
      const total = unitPrice * line.quantity;
      subtotal += total;
      lines.push({ product, productItem, variant, unitPrice, quantity: line.quantity, total });
    }

    const shipping = subtotal >= 25000000 ? 0 : 350000;
    const total = subtotal + shipping;
    const created = new Date(Date.now() - seed.daysAgo * 86400000).toISOString();

    const order = await api('/api/collections/orders/records', {
      method: 'POST',
      body: {
        order_number: seed.number,
        user: seed.userId || '',
        customer_name: seed.customer.name,
        customer_email: seed.customer.email,
        customer_phone: seed.customer.phone,
        shipping_address: {
          recipient_name: seed.customer.name,
          phone: seed.customer.phone,
          address: '7B Bourdillon Road, Ikoyi',
          city: 'Lagos',
          state: 'Lagos',
          country: 'Nigeria',
          postal_code: '101233',
          instructions: '',
        },
        subtotal,
        shipping_fee: shipping,
        discount: 0,
        tax: 0,
        total,
        coupon_code: '',
        payment_provider: 'paystack',
        payment_reference: `SEED-${seed.number}`,
        payment_status: seed.payment,
        status: seed.status,
        tracking_number: seed.status === 'shipped' ? 'GIG-4821190' : '',
        notes: 'Seed order for dashboard testing.',
        paid_at: seed.payment === 'paid' ? created : '',
        created,
      },
    });

    for (const line of lines) {
      await api('/api/collections/order_items/records', {
        method: 'POST',
        body: {
          order: order.id,
          product: line.product.id,
          variant: line.variant ? line.variant.id : '',
          product_name: line.productItem.name,
          product_image: line.product.images?.length
            ? `${BASE}/api/files/products/${line.product.id}/${line.product.images[0]}`
            : '',
          sku: line.productItem.sku,
          variant_label: line.variant ? `${line.variant.color} · ${line.variant.size}` : '',
          unit_price: line.unitPrice,
          quantity: line.quantity,
          total: line.total,
        },
      });
    }

    if (seed.payment === 'paid') {
      await api('/api/collections/payments/records', {
        method: 'POST',
        body: {
          order: order.id,
          provider: 'paystack',
          reference: `SEED-${seed.number}`,
          amount: total,
          status: 'paid',
          verification: { mode: 'seed', note: 'Development seed data, not a real transaction.' },
          transaction_date: created,
        },
      });
    }
    console.log(`order: ${seed.number}`);
  }

  // Wishlist for Ada
  const wishlistLookup = await api(
    `/api/collections/wishlist_items/records?perPage=1&filter=${encodeURIComponent(`user="${ada}"`)}`,
  );
  if (!wishlistLookup.items.length) {
    for (const slug of ['folded-hobo', 'voyage-weekender']) {
      try {
        await api('/api/collections/wishlist_items/records', {
          method: 'POST',
          body: { user: ada, product: productRefs[slug].id },
        });
      } catch (error) {
        console.log(`wishlist skipped: ${error.message.slice(0, 100)}`);
      }
    }
  }

  console.log('\nSeed complete.');
  console.log('Admin dashboard user: admin@omaha.test / OmahaAdmin123!');
  console.log('Customer: ada@omahabags.test / Customer123!');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

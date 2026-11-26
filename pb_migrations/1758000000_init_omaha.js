/// <reference path="../pb_data/types.d.ts" />
/**
 * Omaha schema. All money is stored as integers in kobo (NGN minor units).
 * Access rules enforce ownership and admin roles at the API layer.
 */
migrate(
  (app) => {
    const ADMIN = '@request.auth.role = "admin"';
    const exists = (name) => {
      try {
        app.findCollectionByNameOrId(name);
        return true;
      } catch (err) {
        return false;
      }
    };

    // --- users -------------------------------------------------------------
    let users = null;
    try {
      users = app.findCollectionByNameOrId('users');
    } catch (err) {
      users = null;
    }

    if (!users) {
      users = new Collection({
        type: 'auth',
        name: 'users',
        listRule: 'id = @request.auth.id || ' + ADMIN,
        viewRule: 'id = @request.auth.id || ' + ADMIN,
        createRule: '',
        updateRule: 'id = @request.auth.id',
        deleteRule: 'id = @request.auth.id',
        fields: [
          { name: 'name', type: 'text', max: 120 },
          { name: 'phone', type: 'text', max: 40 },
          { name: 'avatar', type: 'file', maxSelect: 1, maxSize: 5242880, mimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
          { name: 'role', type: 'select', maxSelect: 1, values: ['customer', 'admin'] },
        ],
        passwordAuth: { enabled: true, identityFields: ['email'] },
      });
      app.save(users);
    } else {
      users.listRule = 'id = @request.auth.id || ' + ADMIN;
      users.viewRule = 'id = @request.auth.id || ' + ADMIN;
      users.createRule = '';
      users.updateRule = 'id = @request.auth.id';
      users.deleteRule = 'id = @request.auth.id';
      const existingNames = users.fields.map((f) => f.name);
      if (existingNames.indexOf('phone') === -1) users.fields.add(new TextField({ name: 'phone', max: 40 }));
      if (existingNames.indexOf('role') === -1)
        users.fields.add(new SelectField({ name: 'role', maxSelect: 1, values: ['customer', 'admin'] }));
      app.save(users);
    }
    const usersId = users.id;

    // --- categories --------------------------------------------------------
    if (!exists('categories')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'categories',
          listRule: '',
          viewRule: '',
          createRule: ADMIN,
          updateRule: ADMIN,
          deleteRule: ADMIN,
          fields: [
            { name: 'name', type: 'text', required: true, max: 120 },
            { name: 'slug', type: 'text', required: true, max: 120 },
            { name: 'description', type: 'text', max: 600 },
            { name: 'image', type: 'file', maxSelect: 1, maxSize: 5242880, mimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
            { name: 'featured', type: 'bool' },
            { name: 'sort_order', type: 'number', onlyInt: true },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_categories_slug ON categories (slug)'],
        }),
      );
    }
    const categoriesId = app.findCollectionByNameOrId('categories').id;

    // --- products ----------------------------------------------------------
    if (!exists('products')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'products',
          listRule: 'published = true || ' + ADMIN,
          viewRule: 'published = true || ' + ADMIN,
          createRule: ADMIN,
          updateRule: ADMIN,
          deleteRule: ADMIN,
          fields: [
            { name: 'name', type: 'text', required: true, max: 160 },
            { name: 'slug', type: 'text', required: true, max: 160 },
            { name: 'short_description', type: 'text', max: 300 },
            { name: 'description', type: 'text', max: 8000 },
            { name: 'category', type: 'relation', required: true, collectionId: categoriesId, maxSelect: 1, cascadeDelete: false },
            { name: 'price', type: 'number', required: true, min: 0, onlyInt: true },
            { name: 'discount_price', type: 'number', min: 0, onlyInt: true },
            { name: 'sku', type: 'text', max: 64 },
            {
              name: 'images',
              type: 'file',
              maxSelect: 6,
              maxSize: 8388608,
              mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
              thumbs: ['480x640', '960x1280'],
            },
            { name: 'tags', type: 'json', maxSize: 5000 },
            { name: 'colors', type: 'json', maxSize: 5000 },
            { name: 'sizes', type: 'json', maxSize: 5000 },
            { name: 'specifications', type: 'json', maxSize: 20000 },
            { name: 'featured', type: 'bool' },
            { name: 'best_seller', type: 'bool' },
            { name: 'published', type: 'bool' },
            { name: 'stock', type: 'number', min: 0, onlyInt: true },
            { name: 'seo_title', type: 'text', max: 160 },
            { name: 'seo_description', type: 'text', max: 320 },
          ],
          indexes: [
            'CREATE UNIQUE INDEX idx_products_slug ON products (slug)',
            'CREATE INDEX idx_products_category ON products (category)',
            'CREATE INDEX idx_products_published ON products (published)',
          ],
        }),
      );
    }
    const productsId = app.findCollectionByNameOrId('products').id;

    // --- product variants --------------------------------------------------
    if (!exists('product_variants')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'product_variants',
          listRule: 'product.published = true || ' + ADMIN,
          viewRule: 'product.published = true || ' + ADMIN,
          createRule: ADMIN,
          updateRule: ADMIN,
          deleteRule: ADMIN,
          fields: [
            { name: 'product', type: 'relation', required: true, collectionId: productsId, maxSelect: 1, cascadeDelete: true },
            { name: 'color', type: 'text', max: 60 },
            { name: 'size', type: 'text', max: 60 },
            { name: 'sku', type: 'text', max: 64 },
            { name: 'price_override', type: 'number', min: 0, onlyInt: true },
            { name: 'stock', type: 'number', min: 0, onlyInt: true },
            { name: 'active', type: 'bool' },
          ],
          indexes: [
            'CREATE INDEX idx_variants_product ON product_variants (product)',
            'CREATE INDEX idx_variants_sku ON product_variants (sku)',
          ],
        }),
      );
    }

    // --- addresses ---------------------------------------------------------
    if (!exists('addresses')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'addresses',
          listRule: 'user = @request.auth.id || ' + ADMIN,
          viewRule: 'user = @request.auth.id || ' + ADMIN,
          createRule: '@request.auth.id != "" && user = @request.auth.id',
          updateRule: 'user = @request.auth.id || ' + ADMIN,
          deleteRule: 'user = @request.auth.id || ' + ADMIN,
          fields: [
            { name: 'user', type: 'relation', required: true, collectionId: usersId, maxSelect: 1, cascadeDelete: true },
            { name: 'recipient_name', type: 'text', required: true, max: 120 },
            { name: 'phone', type: 'text', required: true, max: 40 },
            { name: 'address', type: 'text', required: true, max: 400 },
            { name: 'city', type: 'text', required: true, max: 120 },
            { name: 'state', type: 'text', required: true, max: 120 },
            { name: 'country', type: 'text', max: 120 },
            { name: 'postal_code', type: 'text', max: 20 },
            { name: 'instructions', type: 'text', max: 400 },
            { name: 'is_default', type: 'bool' },
          ],
          indexes: ['CREATE INDEX idx_addresses_user ON addresses (user)'],
        }),
      );
    }

    // --- wishlist ----------------------------------------------------------
    if (!exists('wishlist_items')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'wishlist_items',
          listRule: 'user = @request.auth.id || ' + ADMIN,
          viewRule: 'user = @request.auth.id || ' + ADMIN,
          createRule: '@request.auth.id != "" && user = @request.auth.id',
          updateRule: 'user = @request.auth.id || ' + ADMIN,
          deleteRule: 'user = @request.auth.id || ' + ADMIN,
          fields: [
            { name: 'user', type: 'relation', required: true, collectionId: usersId, maxSelect: 1, cascadeDelete: true },
            { name: 'product', type: 'relation', required: true, collectionId: productsId, maxSelect: 1, cascadeDelete: true },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_wishlist_unique ON wishlist_items (user, product)'],
        }),
      );
    }

    // --- orders ------------------------------------------------------------
    if (!exists('orders')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'orders',
          listRule: 'user = @request.auth.id || ' + ADMIN,
          viewRule: 'user = @request.auth.id || ' + ADMIN,
          createRule: null,
          updateRule: null,
          deleteRule: null,
          fields: [
            { name: 'order_number', type: 'text', required: true, max: 40 },
            { name: 'user', type: 'relation', collectionId: usersId, maxSelect: 1, cascadeDelete: false },
            { name: 'customer_name', type: 'text', required: true, max: 160 },
            { name: 'customer_email', type: 'email', required: true },
            { name: 'customer_phone', type: 'text', required: true, max: 40 },
            { name: 'shipping_address', type: 'json', maxSize: 20000 },
            { name: 'subtotal', type: 'number', required: true, min: 0, onlyInt: true },
            { name: 'shipping_fee', type: 'number', min: 0, onlyInt: true },
            { name: 'discount', type: 'number', min: 0, onlyInt: true },
            { name: 'tax', type: 'number', min: 0, onlyInt: true },
            { name: 'total', type: 'number', required: true, min: 0, onlyInt: true },
            { name: 'coupon_code', type: 'text', max: 64 },
            { name: 'payment_provider', type: 'select', maxSelect: 1, values: ['paystack', 'manual'] },
            {
              name: 'payment_status',
              type: 'select',
              maxSelect: 1,
              values: ['pending', 'paid', 'failed', 'refunded'],
            },
            {
              name: 'status',
              type: 'select',
              maxSelect: 1,
              values: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
            },
            { name: 'payment_reference', type: 'text', max: 120 },
            { name: 'tracking_number', type: 'text', max: 120 },
            { name: 'notes', type: 'text', max: 2000 },
            { name: 'paid_at', type: 'date' },
          ],
          indexes: [
            'CREATE UNIQUE INDEX idx_orders_number ON orders (order_number)',
            'CREATE UNIQUE INDEX idx_orders_reference ON orders (payment_reference)',
            'CREATE INDEX idx_orders_user ON orders (user)',
            'CREATE INDEX idx_orders_status ON orders (status)',
          ],
        }),
      );
    }
    const ordersId = app.findCollectionByNameOrId('orders').id;

    // --- order items -------------------------------------------------------
    if (!exists('order_items')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'order_items',
          listRule: 'order.user = @request.auth.id || ' + ADMIN,
          viewRule: 'order.user = @request.auth.id || ' + ADMIN,
          createRule: null,
          updateRule: null,
          deleteRule: null,
          fields: [
            { name: 'order', type: 'relation', required: true, collectionId: ordersId, maxSelect: 1, cascadeDelete: true },
            { name: 'product', type: 'relation', collectionId: productsId, maxSelect: 1, cascadeDelete: false },
            { name: 'variant', type: 'relation', collectionId: app.findCollectionByNameOrId('product_variants').id, maxSelect: 1, cascadeDelete: false },
            { name: 'product_name', type: 'text', required: true, max: 200 },
            { name: 'product_image', type: 'text', max: 500 },
            { name: 'sku', type: 'text', max: 64 },
            { name: 'variant_label', type: 'text', max: 120 },
            { name: 'unit_price', type: 'number', required: true, min: 0, onlyInt: true },
            { name: 'quantity', type: 'number', required: true, min: 1, onlyInt: true },
            { name: 'total', type: 'number', required: true, min: 0, onlyInt: true },
          ],
          indexes: ['CREATE INDEX idx_order_items_order ON order_items (order)'],
        }),
      );
    }

    // --- payments ----------------------------------------------------------
    if (!exists('payments')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'payments',
          listRule: ADMIN,
          viewRule: ADMIN,
          createRule: null,
          updateRule: null,
          deleteRule: null,
          fields: [
            { name: 'order', type: 'relation', required: true, collectionId: ordersId, maxSelect: 1, cascadeDelete: true },
            { name: 'provider', type: 'select', maxSelect: 1, values: ['paystack', 'manual'] },
            { name: 'reference', type: 'text', required: true, max: 120 },
            { name: 'amount', type: 'number', required: true, min: 0, onlyInt: true },
            { name: 'status', type: 'select', maxSelect: 1, values: ['pending', 'paid', 'failed', 'refunded'] },
            { name: 'verification', type: 'json', maxSize: 100000 },
            { name: 'transaction_date', type: 'date' },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_payments_reference ON payments (reference)'],
        }),
      );
    }

    // --- reviews -----------------------------------------------------------
    if (!exists('reviews')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'reviews',
          listRule: 'status = "approved" || ' + ADMIN,
          viewRule: 'status = "approved" || ' + ADMIN,
          createRule: '@request.auth.id != "" && user = @request.auth.id',
          updateRule: ADMIN,
          deleteRule: 'user = @request.auth.id || ' + ADMIN,
          fields: [
            { name: 'user', type: 'relation', required: true, collectionId: usersId, maxSelect: 1, cascadeDelete: true },
            { name: 'product', type: 'relation', required: true, collectionId: productsId, maxSelect: 1, cascadeDelete: true },
            { name: 'rating', type: 'number', required: true, min: 1, max: 5, onlyInt: true },
            { name: 'title', type: 'text', max: 140 },
            { name: 'content', type: 'text', required: true, max: 2000 },
            { name: 'status', type: 'select', maxSelect: 1, values: ['pending', 'approved', 'rejected'] },
            { name: 'verified_purchase', type: 'bool' },
            { name: 'author_name', type: 'text', max: 120 },
          ],
          indexes: ['CREATE INDEX idx_reviews_product ON reviews (product)'],
        }),
      );
    }

    // --- coupons -----------------------------------------------------------
    if (!exists('coupons')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'coupons',
          listRule: ADMIN,
          viewRule: ADMIN,
          createRule: ADMIN,
          updateRule: ADMIN,
          deleteRule: ADMIN,
          fields: [
            { name: 'code', type: 'text', required: true, max: 64 },
            { name: 'type', type: 'select', maxSelect: 1, values: ['percent', 'fixed'] },
            { name: 'value', type: 'number', min: 0, onlyInt: true },
            { name: 'expires_at', type: 'date' },
            { name: 'min_purchase', type: 'number', min: 0, onlyInt: true },
            { name: 'max_discount', type: 'number', min: 0, onlyInt: true },
            { name: 'usage_limit', type: 'number', min: 0, onlyInt: true },
            { name: 'used_count', type: 'number', min: 0, onlyInt: true },
            { name: 'active', type: 'bool' },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_coupons_code ON coupons (code)'],
        }),
      );
    }

    // --- newsletter --------------------------------------------------------
    if (!exists('newsletter_subscribers')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'newsletter_subscribers',
          listRule: ADMIN,
          viewRule: ADMIN,
          createRule: '',
          updateRule: ADMIN,
          deleteRule: ADMIN,
          fields: [
            { name: 'email', type: 'email', required: true },
            { name: 'status', type: 'select', maxSelect: 1, values: ['subscribed', 'unsubscribed'] },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_newsletter_email ON newsletter_subscribers (email)'],
        }),
      );
    }

    // --- inventory logs ----------------------------------------------------
    if (!exists('inventory_logs')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'inventory_logs',
          listRule: ADMIN,
          viewRule: ADMIN,
          createRule: null,
          updateRule: null,
          deleteRule: null,
          fields: [
            { name: 'product', type: 'relation', collectionId: productsId, maxSelect: 1, cascadeDelete: false },
            { name: 'variant', type: 'relation', collectionId: app.findCollectionByNameOrId('product_variants').id, maxSelect: 1, cascadeDelete: true },
            { name: 'adjustment', type: 'number', required: true, onlyInt: true },
            { name: 'reason', type: 'text', max: 300 },
            { name: 'admin', type: 'relation', collectionId: usersId, maxSelect: 1, cascadeDelete: false },
          ],
          indexes: ['CREATE INDEX idx_inventory_product ON inventory_logs (product)'],
        }),
      );
    }

    // --- store settings ----------------------------------------------------
    if (!exists('store_settings')) {
      app.save(
        new Collection({
          type: 'base',
          name: 'store_settings',
          listRule: '',
          viewRule: '',
          createRule: ADMIN,
          updateRule: ADMIN,
          deleteRule: ADMIN,
          fields: [
            { name: 'announcement', type: 'text', max: 240 },
            { name: 'shipping_fee', type: 'number', min: 0, onlyInt: true },
            { name: 'free_shipping_threshold', type: 'number', min: 0, onlyInt: true },
            { name: 'tax_rate', type: 'number', min: 0, max: 1 },
            { name: 'low_stock_threshold', type: 'number', min: 0, onlyInt: true },
            { name: 'paystack_enabled', type: 'bool' },
            { name: 'support_email', type: 'email' },
            { name: 'updated_by', type: 'relation', collectionId: usersId, maxSelect: 1, cascadeDelete: false },
          ],
        }),
      );
    }
  },
  (app) => {
    const names = [
      'store_settings',
      'inventory_logs',
      'newsletter_subscribers',
      'coupons',
      'reviews',
      'payments',
      'order_items',
      'orders',
      'wishlist_items',
      'addresses',
      'product_variants',
      'products',
      'categories',
    ];
    for (const name of names) {
      try {
        app.delete(app.findCollectionByNameOrId(name));
      } catch (err) {
        // already gone
      }
    }
  },
);

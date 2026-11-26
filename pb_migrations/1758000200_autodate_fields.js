/// <reference path="../pb_data/types.d.ts" />
/**
 * PocketBase v0.23+ makes the `created`/`updated` system fields optional for
 * custom collections. Register them explicitly so sorting and filtering by
 * date works across the whole schema.
 */
migrate(
  (app) => {
    const collections = [
      'users',
      'categories',
      'products',
      'product_variants',
      'addresses',
      'wishlist_items',
      'orders',
      'order_items',
      'payments',
      'reviews',
      'coupons',
      'newsletter_subscribers',
      'inventory_logs',
      'store_settings',
    ];

    for (const name of collections) {
      let collection;
      try {
        collection = app.findCollectionByNameOrId(name);
      } catch (err) {
        continue;
      }
      const fieldNames = collection.fields.map((field) => field.name);
      let changed = false;
      if (fieldNames.indexOf('created') === -1) {
        collection.fields.add(new AutodateField({ name: 'created', onCreate: true }));
        changed = true;
      }
      if (fieldNames.indexOf('updated') === -1) {
        collection.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }));
        changed = true;
      }
      if (changed) app.save(collection);
    }
  },
  (app) => {
    // Fields are additive; no destructive rollback required.
  },
);

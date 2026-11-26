/// <reference path="../pb_data/types.d.ts" />
/**
 * Store settings singleton + review moderation helpers.
 */
migrate(
  (app) => {
    const settings = app.findCollectionByNameOrId('store_settings');
    const existing = app.findRecordsByFilter('store_settings', '', '', 1, 0);
    if (existing.length === 0) {
      const record = new Record(settings);
      record.set('announcement', 'Complimentary Lagos delivery on orders over ₦250,000');
      record.set('shipping_fee', 350000);
      record.set('free_shipping_threshold', 25000000);
      record.set('tax_rate', 0);
      record.set('low_stock_threshold', 4);
      record.set('paystack_enabled', true);
      record.set('support_email', 'orders@omahabags.com');
      app.save(record);
    }
  },
  (app) => {
    // Data-only migration; nothing to roll back.
  },
);

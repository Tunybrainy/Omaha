/// <reference path="../pb_data/types.d.ts" />
/**
 * Switch the payment provider to Monnify and point auth emails at the
 * storefront's reset-password and verify-email pages.
 */
migrate(
  (app) => {
    // --- Auth email templates -------------------------------------------------
    // The storefront routes are /reset-password?token=... and /verify-email?token=...
    // {APP_URL} is the frontend origin stored in Settings -> Application URL.
    const users = app.findCollectionByNameOrId('users');
    users.resetPasswordTemplate = {
      subject: 'Reset your {APP_NAME} password',
      body:
        '<p>Hello,</p>\n' +
        '<p>We received a request to reset the password for your {APP_NAME} account.</p>\n' +
        '<p>\n' +
        '  <a class="btn" href="{APP_URL}/reset-password?token={TOKEN}" target="_blank" rel="noopener">Reset password</a>\n' +
        '</p>\n' +
        '<p>This link expires after one hour. If you did not request a password reset, you can ignore this email.</p>\n' +
        '<p>\n' +
        '  Thanks,<br/>\n' +
        '  {APP_NAME} team\n' +
        '</p>',
    };
    users.verificationTemplate = {
      subject: 'Verify your {APP_NAME} email',
      body:
        '<p>Hello,</p>\n' +
        '<p>Thank you for joining us at {APP_NAME}.</p>\n' +
        '<p>\n' +
        '  <a class="btn" href="{APP_URL}/verify-email?token={TOKEN}" target="_blank" rel="noopener">Verify email</a>\n' +
        '</p>\n' +
        '<p>If you did not create an account, you can ignore this email.</p>\n' +
        '<p>\n' +
        '  Thanks,<br/>\n' +
        '  {APP_NAME} team\n' +
        '</p>',
    };
    app.save(users);

    // --- Payment provider select values --------------------------------------
    const orders = app.findCollectionByNameOrId('orders');
    const orderProvider = orders.fields.getByName('payment_provider');
    if (orderProvider) {
      orderProvider.values = ['monnify', 'paystack', 'manual'];
      app.save(orders);
    }

    const payments = app.findCollectionByNameOrId('payments');
    const paymentProvider = payments.fields.getByName('provider');
    if (paymentProvider) {
      paymentProvider.values = ['monnify', 'paystack', 'manual'];
      app.save(payments);
    }

    // --- Store settings field rename -----------------------------------------
    const settingsCollection = app.findCollectionByNameOrId('store_settings');
    const oldField = settingsCollection.fields.getByName('paystack_enabled');
    if (oldField && !settingsCollection.fields.getByName('monnify_enabled')) {
      oldField.name = 'monnify_enabled';
      app.save(settingsCollection);
    }

    // --- Existing demo rows used the old provider name -----------------------
    // No live Paystack transactions existed before this switch, so relabel them.
    const oldOrders = app.findRecordsByFilter('orders', 'payment_provider = "paystack"', '', 10000, 0);
    for (let i = 0; i < oldOrders.length; i++) {
      oldOrders[i].set('payment_provider', 'monnify');
      app.save(oldOrders[i]);
    }
    const oldPayments = app.findRecordsByFilter('payments', 'provider = "paystack"', '', 10000, 0);
    for (let i = 0; i < oldPayments.length; i++) {
      oldPayments[i].set('provider', 'monnify');
      app.save(oldPayments[i]);
    }

    // --- Application URL + sender defaults for auth emails -------------------
    const settings = app.settings();
    const appOrigin = ($os.getenv('APP_ORIGIN') || 'http://127.0.0.1:5173').replace(/\/+$/, '');
    settings.meta.appName = 'OMAHA';
    settings.meta.appURL = appOrigin;
    settings.meta.senderName = $os.getenv('SMTP_SENDER_NAME') || 'OMAHA';
    settings.meta.senderAddress = $os.getenv('SMTP_SENDER_EMAIL') || 'no-reply@omahabags.com';
    app.save(settings);
  },
  (app) => {
    // Provider/template changes are additive; no destructive rollback.
  },
);

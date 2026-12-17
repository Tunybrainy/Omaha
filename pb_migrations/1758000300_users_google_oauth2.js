/// <reference path="../pb_data/types.d.ts" />
/**
 * Enable Google OAuth2 sign-in on the users collection. Credentials come from
 * GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET when the migration runs; otherwise
 * OAuth2 stays enabled and the provider can be added from the PocketBase
 * dashboard (Users collection -> Options -> OAuth2 -> Google).
 */
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');
    const clientId = $os.getenv('GOOGLE_CLIENT_ID') || '';
    const clientSecret = $os.getenv('GOOGLE_CLIENT_SECRET') || '';

    const providers = [];
    if (clientId && clientSecret) {
      providers.push({
        name: 'google',
        clientId: clientId,
        clientSecret: clientSecret,
        displayName: 'Google',
      });
    }

    users.oauth2 = {
      enabled: true,
      providers: providers,
      mappedFields: { name: 'name' },
    };
    app.save(users);
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users');
    users.oauth2 = { enabled: false, providers: [], mappedFields: {} };
    app.save(users);
  },
);

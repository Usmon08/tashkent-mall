# Required account access

The public app entry now requires a non-anonymous Supabase user. The mandatory login dialog has no guest, backdrop-close or Escape bypass. Email registration, email/password login and the existing Google OAuth flow remain available. No new users, provider settings or production database permissions are created by this change.

`RequireAuth` validates sessions with `auth.getUser(access_token)` before mounting `MallProvider` or the mall/avatar UI. Cached session payloads alone do not unlock the app. Auth callbacks remain synchronous; server validation runs after the SDK lock is released. Revision checks discard stale responses on session changes. Missing configuration, rejected sessions and verification failures keep the app locked. Logout and cross-tab auth events unmount the mall; profile state is keyed by verified user ID.

This controls application access. Static frontend assets and the public Samsung catalogue snapshot are not confidential server resources. Existing server API authorization and Supabase RLS remain responsible for protecting private data and privileged operations; this change does not replace them or alter public catalogue policies.

Validation: production TypeScript/Vite build; `tests/auth-required.cjs` uses a separate Vite build with synthetic Supabase settings and intercepted local routes to test desktop/mobile login, deep links, rejected credentials/cache, server verification, reload, cross-tab logout, anonymous/unconfigured rejection and password non-persistence. It creates no live users and does not exercise real credentials or a real Google account.

For the test build, set `VITE_SUPABASE_URL=https://auth.orbit.test` and `VITE_SUPABASE_ANON_KEY=synthetic-public-key` in the current shell only, then run `npm exec -- vite build --outDir dist-auth-test`. Keep the normal `dist` build unconfigured for the fail-closed test. Run `node tests/auth-required.cjs` and `node tests/brand-browser.cjs` with Playwright Core available through `ORBIT_PLAYWRIGHT_PATH`. Never deploy the synthetic test build.

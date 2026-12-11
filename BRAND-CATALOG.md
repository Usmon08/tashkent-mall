# Brand showrooms and Samsung Uzbekistan catalogue

Sixty default, unowned showroom slots use distinct international brand names. These are independent ORBIT showcases, not official stores or franchises. Existing owned slots and seller products override sample branding; no database rows are renamed or imported.

Samsung uses a public snapshot from samsung.com/uz_uz. The importer discovers every product-finder category linked in the site's navigation, follows all finder pages, and imports each unique model variant. Coverage and counts are recorded in the snapshot; this is not a guarantee of purchasable stock or every historical product page. Colours/storage count as variants. Product descriptions contain factual model/chip identifiers, without copied marketing text. Missing prices remain unknown; purchase buttons open the source product page. No ORBIT checkout or merchant inventory is fabricated.

Refresh from the candidate directory with `node scripts/sync-samsung.mjs`, inspect the generated diff, then build/deploy. Failed requests or category pagination prevent replacing the previous snapshot. No API key is required. A redesign of Samsung's public API may require updating the importer. The current snapshot is not continuously synchronized. Other brand catalogues are explicitly unconnected and do not show generic sample merchandise under their names.

The JSON loads on opening the Samsung showroom or search, separately from private account state. The app now requires a verified non-anonymous account before opening the mall; see AUTH-REQUIRED.md for the test build setup. Only 24 cards render per page and at most nine products display inside the 3D showroom. Product photographs appear on 3D display planes; no volumetric models are invented when Samsung supplies no GLB asset.

Checks: `npm run build`, `node tests/brands.cjs`, `node tests/product-media.cjs`, `node tests/escalators.cjs`. `tests/brand-browser.cjs` / `tests/product-catalog.cjs` test desktop/mobile against local built assets, intercept remote services, and use synthetic image responses. No real orders, payments, live database writes or account changes are exercised.

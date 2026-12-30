# Testing

## Test stack and commands
From the repository root, with Node 22 and npm available:

```powershell
npm ci
npx prisma generate
npm run lint
npm run build
npm run dev
```

Configure an isolated PostgreSQL instance and `DATABASE_URL` for database-backed checks. Apply checked-in migrations to that database using `npx prisma migrate deploy` before exercising flows. Dev normally serves localhost:3000. Docker uses its own dependency install and build steps.

## Test layout
Run `npx tsc --noEmit` and the scripts below individually. Use a separate, disposable, migrated PostgreSQL database for each suite. These scripts write fixtures. Set `DATABASE_URL` explicitly in every shell, including the server shell.

| Database | Command | Server |
|---|---|---|
| matin_payment_fixture | `node tests/checkout.integration.mjs` | Starts its own local Next server on 3118 and a simulated gateway |
| matin_search | `node --experimental-strip-types tests/product-search.integration.mjs` | None |
| matin_variants | `node tests/variant-pages.integration.mjs` | 127.0.0.1 port 43138 |
| matin_pilot_qa | `node tests/variant-pilot.integration.mjs` | 127.0.0.1 port 43139 |

Run checkout sequentially with `$env:TZ='Asia/Tehran'` and `$env:PGOPTIONS='-c timezone=Asia/Tehran'`, then repeat with both set to use UTC in a fresh shell. Fixture deadlines must use UTC for timestamp columns without time zones.

Both variant suites check for the exact URL `postgresql://postgres@127.0.0.1:55439/<database>` using the respective database name above. Build once with a local database, copy public and .next/static into the corresponding paths under .next/standalone, then run `node .next/standalone/server.js` with HOSTNAME set to 127.0.0.1, the listed PORT, matching NEXTAUTH_URL and a temporary NEXTAUTH_SECRET. Stop the test server after each suite.

## Test scope matrix

| Area | Suggested manual check |
|---|---|
| Storefront | Open home, product and article lists, detail pages, and an unknown slug. |
| Login | Use a test account and controlled SMS configuration. Verify successful sign-in and guest redirects. |
| Checkout | Use a seeded test DB and an isolated or stubbed gateway. Check order state, repeat callback behavior, and stock changes. |
| SEO | Fetch local `/robots.txt` and `/sitemap.xml` and follow sample URLs. Inspect canonical, Open Graph and JSON-LD on rendered detail pages. |

## Mocking and isolation
The checkout integration test requires a disposable PostgreSQL database named `matin_payment_fixture` on `127.0.0.1`. Set `DATABASE_URL` to that database, run `npm exec -- prisma migrate deploy` and `npm exec -- prisma generate`, then run `node tests/checkout.integration.mjs`. The test starts a Next.js development server on port 3118 and a gateway fixture on an ephemeral loopback port. It sets its own session, schedule, and gateway credentials and leaves SMS out of the payment flow. It checks payment ownership, concurrent stock holds, repeated callbacks, late settlement, and recovery without a browser return. Remove the disposable database after testing.

## Coverage and quality signals
No configured coverage threshold was identified. The image workflow builds and pushes a Docker image.

## SEO and performance release checklist

- [x] Compare the live `robots.txt`, sitemap and public and private page metadata with the local changes.
- [x] Verify canonical URLs, redirects, 404 responses, pagination, private `noindex` headers and structured data using the production build. The standalone server passed 56 HTTP checks and a mobile browser smoke test. All 29 URLs in the fixture sitemap returned 200 with their expected canonical. Persian slugs, search parameters containing `%`, Explore eligibility and a legacy Explore redirect were included.
- [x] Compare the median mobile LCP over three runs with the same local data and simulated network and CPU. The home page went from 2.21 to 1.66 s, the catalog from 1.88 to 1.65 s, the product page from 2.04 to 1.62 s and the article from 1.58 to 1.40 s. CLS was zero in all measured runs. The first home run in the final set reached 2.64 s. Median JavaScript transfer increased by roughly 1–8 kB by route. Field Core Web Vitals remain unmeasured.
- [ ] Before switching production traffic, deploy the pending Prisma migrations against the server database and verify the release image starts with the production environment.
- [ ] Configure the HTTPS `www` host to redirect to `https://matinhomee.ir` with the path and query intact. The live `https://www.matinhomee.ir/products?page=2` returned 200 during review. The non-`www` HTTP URL returned 301 to the expected HTTPS URL. After deployment, verify both redirects, the live robots and sitemap responses, a Persian product URL, an eligible Explore URL and the proxy's private `X-Robots-Tag` headers.
- [ ] Submit the live sitemap in Google Search Console. Inspect the canonical and crawl status of the homepage, a category, a product and an eligible Explore page. Review field Core Web Vitals when data is available.

## Storefront performance rollout

- [x] Compare the start time of the catalog's LCP image with TTFB. Browser tests confirmed that the first two card images load eagerly and subsequent cards retain lazy loading. The median image-start delay went from 1.46 s to 0.13 s.
- [x] Compare browser TTFB with application timings on the local standalone build. With loopback rate limiting enabled, the sampled warm catalog card reads took 13–22 ms and the guard took 6–45 ms. The first measured ranking query took 178 ms and later requests reused the cached result.
- [x] Verify admin category and magazine edits appear on the next public request. The local test also changed a variant price and archived a product, then verified the quick-buy responses.
- [x] Confirm opening a product card's purchase dialog starts the options request and loads the variant selector JavaScript. Tested retry and an Explore result restricted to the selected size and material.
- [x] Compare selected image widths and transfer at mobile DPR 2. The example product image went from 46.3 kB to 39.2 kB and the article cover from 46.3 kB to 36.8 kB. The local optimizer returned `MISS` then `HIT` for a new image size, and a second standalone process reused the disk entry.
- [x] Verify the feed locally on the production build. The browser showed two cards initially, no early pagination request and four cards per scroll until all 18 fixture products appeared.
- [ ] On staging, collect Nginx upstream timing and confirm the image cache survives replacing the app container with the Compose volume. After deployment, repeat the live checks and compare field metrics when sufficient traffic is available.

The comparison used three mobile browser sessions per route on the standalone production build with an identical database, 100 ms simulated latency, 200 kB/s download and 4× CPU slowdown.

| Route | Median LCP before | Median LCP after |
|---|---:|---:|
| Homepage | 1.97 s | 1.90 s |
| Catalog | 2.20 s | 1.64 s |
| Product detail | 1.90 s | 1.77 s |
| Article detail | 1.56 s | 1.46 s |

CLS was zero for these runs. The first homepage load on the updated server took 4.05 s. Catalog HTML transfer fell from 12.0 kB to 10.9 kB and initial JavaScript transfer rose by about 1 kB.

For staging timing, enable `STOREFRONT_TIMING=1` and collect `[storefront-timing]` entries for the rate limiter and catalog queries. Toggle it off after sampling. The app logs contain an operation name and elapsed milliseconds. In Nginx, record `$request_time`, `$upstream_header_time` and `$upstream_response_time` for the same public requests. Compare with the browser's TTFB to distinguish upstream work from connection and delivery time.

For a new empty performance fixture database, compare the checked-in migrations with the current schema before seeding. The current migration chain and Prisma schema differ, including product discounts and the article image column. This review used a separate empty local database initialized from the current schema.

## Evidence
- [Scripts](../../package.json), [Prisma config](../../prisma.config.ts), [Dockerfile](../../Dockerfile), [workflow](../../.github/workflows/deploy.yml), [gateway](../../src/lib/zarinpal.ts), [sitemap](../../src/app/sitemap.ts).

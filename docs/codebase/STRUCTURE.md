# Codebase structure

## Top-level map
`src/` holds application source, `prisma/` holds schema and migrations, and `public/` holds static assets. `.github/workflows/` holds the image build/push workflow. Dockerfile and Compose describe container execution. The project also contains agent and editor configuration directories.

## Entry points and public pages

| Route | Source |
|---|---|
| `/` | [Home](../../src/app/page.tsx) |
| `/about` | [About](../../src/app/about/page.tsx) |
| `/products`, `/products/[slug]` | [Listing/search](../../src/app/products/page.tsx), [details](../../src/app/products/%5Bslug%5D/page.tsx) |
| `/products/[slug]/v/[variantId]` | [SKU selection, canonical policy, pilot URLs and tests](VARIANTS.md) |
| `/categories`, `/category/[slug]` | [Listing](../../src/app/categories/page.tsx), [details](../../src/app/category/%5Bslug%5D/page.tsx) |
| `/articles`, `/articles/[slug]` | [Listing](../../src/app/articles/page.tsx), [details](../../src/app/articles/%5Bslug%5D/page.tsx) |
| `/explore/[slug]` | [Programmatic landing page](../../src/app/explore/%5Bslug%5D/page.tsx) |
| `/login`, `/cart` | [Login](../../src/app/login/page.tsx), [cart](../../src/app/cart/page.tsx) |
| `/payment/verify`, `/payment/result` | [Server gateway return](../../src/app/payment/verify/route.ts) and [owner-only result](../../src/app/payment/result/page.tsx) |
| `/sitemap.xml`, `/robots.txt` | [Sitemap](../../src/app/sitemap.ts), [robots](../../src/app/robots.ts) |

The [root layout](../../src/app/layout.tsx) is shared. The [proxy](../../src/proxy.ts) guards dashboard, checkout and admin pages. HTTP handlers live under `src/app/api/`; uploaded-file reads have their own `/uploads/[filename]` route.

The homepage product feed renders its first two cards on the server. [The feed endpoint](../../src/app/api/products/feed/route.ts) supplies up to four more non-archived products per request using the last displayed product ID as a cursor.

[Quick-buy options](../../src/app/api/products/%5Bid%5D/options/route.ts) are read when the customer opens a card's purchase dialog. The response is uncached and respects the variant filter on Explore pages. [The card projection](../../src/lib/catalog-card.ts) keeps the initial lists and feed responses small.

## Module boundaries
`src/components/` contains shared UI, storefront, home, layout and admin components. `src/lib/` holds database, gateway, rate limiting and product helpers. `src/store/` holds cart state and `src/types/` holds NextAuth type augmentation.

## Naming and organization
App Router folders represent URL segments. Brackets mark dynamic segments. `page.tsx`, `layout.tsx` and `route.ts` are framework entry points. Reusable components use names such as `ProductCard.tsx`.

## Evidence
- [Proxy](../../src/proxy.ts), [cart store](../../src/store/useCartStore.ts), [deployment workflow](../../.github/workflows/deploy.yml), and route sources above.

# Architecture

## Architectural style
One Next.js App Router application hosts storefront, customer dashboard, admin UI and HTTP APIs. Server pages and handlers use a shared Prisma client over PostgreSQL. Client components handle interaction and maintain cart state with Zustand.

## System flows

### Sign-in
[Login](../../src/app/login/page.tsx) requests an OTP from [send-otp](../../src/app/api/auth/send-otp/route.ts). The handler enforces PostgreSQL-backed limits, stores an expiring OTP digest and calls SMS.ir. The browser calls NextAuth `signIn("credentials")`. The [auth configuration](../../src/lib/auth.ts) consumes the OTP and finds or creates the user in one transaction. Session reads fetch the user's current role from PostgreSQL. [Proxy](../../src/proxy.ts) redirects anonymous users, and the admin layout and mutations enforce the admin role. [Register](../../src/app/api/auth/register/route.ts) is a separate HTTP handler that hashes passwords.

### Checkout and payment
1. [Checkout page](../../src/app/checkout/page.tsx) checks the session and renders [CheckoutForm](../../src/app/checkout/CheckoutForm.tsx).
2. The form posts cart and shipping data and a request ID to [checkout API](../../src/app/api/checkout/route.ts). The server validates quantities, calculates the amount from database prices and creates the order before initiating payment. A retry with the same request ID reuses the stored payment redirect when available.
3. Zarinpal returns to [payment verify page](../../src/app/payment/verify/page.tsx), which posts authority and status to [verify API](../../src/app/api/payment/verify/route.ts). The handler verifies the saved amount with the gateway, claims the receipt atomically and applies the stock update once. The [stale-order endpoint](../../src/app/api/cron/cancel-orders/route.ts) expires unpaid pending orders.

### Metadata and discovery
- [Shared SEO settings](../../src/lib/seo.ts) use `https://matinhomee.ir` for metadata, sitemap and crawler references. Product and article details emit absolute Open Graph and JSON-LD URLs. Public catalog and article pages use self-canonical pagination; product search results use `noindex, follow`.
- [Sitemap](../../src/app/sitemap.ts) reads products, non-empty categories, published articles and Explore combinations in parallel. Product and article dates come from the database. [Explore](../../src/lib/explore.ts) only indexes combinations present together on an active, orderable variant. Explore URLs encode the three parts as `category-slug~size~material`. A legacy URL redirects when it matches exactly one eligible combination.
- [Robots](../../src/app/robots.ts) links the sitemap and restricts API crawling while allowing the category data used in navigation. Private and transaction pages emit an `X-Robots-Tag` from [Next config](../../next.config.ts) alongside their existing access controls.

## Layer responsibilities and reused patterns
App Router pages compose server reads and client UI. Route handlers return JSON for mutations and gateway callbacks. `src/lib/db.ts` owns Prisma client construction and development reuse. The product service exists alongside direct page queries. The schema defines products, variants, users, addresses, orders, OTPs and content entities.

The homepage [caches magazine cards and confirmed-sales ranking IDs](../../src/lib/home-content.ts). [Category navigation](../../src/lib/store-categories.ts) and magazine data use five-minute revalidation with invalidation on the associated admin mutations. Ranking IDs revalidate after one minute. Product cards and quick-buy options query current catalog data. The homepage HTML remains request-rendered.

## Known architecture risks
Payment receipt (`Order.refId`) is the persisted marker for bank acceptance. Fulfillment can advance separately after a receipt is recorded. A verified payment can recover a locally expired order. Sourced-to-order fulfillment continues without an inventory reservation or a new stock floor.

Checkout crosses database and gateway boundaries, while inventory changes at verification time. Review retries and concurrent order transitions together. Sitemap and Explore share active-variant and taxonomy rules. See [Concerns](CONCERNS.md).

## Evidence
- Linked handlers above, [database client](../../src/lib/db.ts), [schema](../../prisma/schema.prisma), [product detail](../../src/app/products/%5Bslug%5D/page.tsx), [article detail](../../src/app/articles/%5Bslug%5D/page.tsx), [category detail](../../src/app/category/%5Bslug%5D/page.tsx), [explore](../../src/app/explore/%5Bslug%5D/page.tsx).

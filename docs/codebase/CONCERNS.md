# Codebase concerns

## Review priorities
1. **Payment and inventory.** Verify retry behavior, concurrent order transitions and stock consistency across checkout, verification and cancellation. Stock is checked in checkout and updated in verification.
2. **Indexing and canonical hosts.** Metadata, sitemap and robots use the same first-party origin. Verify the deployed redirects and headers at the reverse proxy.
3. **Explore URLs.** The sitemap emits combinations present on one orderable variant. Verify that the production catalog contains the expected size and material attributes after deployment.

## Technical debt
The README is starter documentation. It references `app/page.tsx` and Geist while the implemented home lives under `src/app/` and the root layout uses Vazirmatn. The checkout has no npm test script. No TODO/FIXME/HACK markers were found in the `src/` text search.

## Security review starting points
Read the OTP issuance and verification paths, rate limiting, NextAuth role propagation, the proxy, and each API's own checks. For payment review, follow order ownership and state transitions across the gateway boundary. These are review targets.

## Performance and scaling
The dynamic sitemap enumerates eligible variants rather than sending a database count for every possible combination. [TODO] Watch sitemap size and response time with the production catalog. Measure field Core Web Vitals after deployment.

## Fragile or high-churn areas
The 90-day local git log (file appearances per commit listing) puts Header at 11, storefront ProductCard and home FeaturedProducts at 10 each, and Footer and sitemap at 8 each.

## Team intent
1. The official public domain is `https://matinhomee.ir`. Use «متین هوم» as the primary site name and «کالای خواب متین» as its alternate name.
2. Explore pages are intended to exist. The sitemap and pages agree on the same-variant size/material rule, including sourced-to-order products.
3. [TODO] Review indexing and URL discovery in Search Console after the new sitemap is live.

## Evidence
- [README](../../README.md), [root layout](../../src/app/layout.tsx), [sitemap](../../src/app/sitemap.ts), [explore](../../src/app/explore/%5Bslug%5D/page.tsx), [rate limiting](../../src/lib/rate-limit.ts), [checkout](../../src/app/api/checkout/route.ts), [verification](../../src/app/api/payment/verify/route.ts), [scripts](../../package.json), and local `git log --since="90 days ago" --format= --name-only`.

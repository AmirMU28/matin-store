# External integrations

## Inventory
- SMS.ir sends verification messages from the OTP handler. It uses `SMS_IR_API_KEY`, `SMS_IR_TEMPLATE_ID` and optional `SMS_IR_PARAM_NAME`.
- Zarinpal initiates and verifies payments via `src/lib/zarinpal.ts`. The module reads `ZARINPAL_MERCHANT_ID` and selects its endpoints using `IS_SANDBOX`, currently false.
- NextAuth uses credentials and JWT sessions. `NEXTAUTH_URL` is also read when constructing checkout callbacks and crawler URLs.

## Data stores
PostgreSQL is accessed through the Prisma PostgreSQL adapter with `DATABASE_URL`. Compose declares a persistent database volume and a mount for uploads. The local schema and migrations are versioned under `prisma/`.

## Secrets
Compose requires `POSTGRES_PASSWORD`. On an existing PostgreSQL volume, set it to the active database password or rotate the database role and application configuration together. Setting the Compose variable alone does not rotate an existing role.

OTP issuance and verification require a stable `NEXTAUTH_SECRET` shared across application instances. Apply [the AuthRateLimit migration](../../prisma/migrations/20261122000000_add_auth_rate_limit/migration.sql) before deploying the application. Existing database installations may have been initialized from the Prisma schema, so verify migration history before running the full migration chain.

Apply [the admin operations migration](../../prisma/migrations/20261122120000_add_admin_operations/migration.sql) before deploying the dashboard and checkout changes. It adds order history, shipping fields, the payment timestamp, and product availability. Existing products default to `AVAILABLE`. For historical sales with a receipt and no recorded payment timestamp, the dashboard and confirmed-sales filter use the creation date.

## Public request limits

Set `RATE_LIMIT_INGRESS_SECRET` to a new random secret in the app environment to enable the request guard. Set the same value on the reverse proxy. At the final hop to Next.js, overwrite both request headers with trusted values. For Nginx, the relevant directives inside the location forwarding to Next.js are:

```nginx
proxy_set_header X-Matin-Client-IP $remote_addr;
proxy_set_header X-Matin-Ingress "<same random secret>";
```

If the proxy sits behind a CDN, configure trusted upstream addresses and real-IP handling before using `$remote_addr`. Restrict direct access to the Next.js port, and send cron and health checks through the trusted ingress. Keep the ingress secret in private configuration. Requests matched by the guard without valid ingress headers get `403`. Without the environment variable, existing deployments continue without this guard.

Per IPv4 address or IPv6 /64, the app permits 10 dynamic requests per one-second window, 30 page reads per one-minute window, and 10 auth POST requests per one-minute window. Next.js page prefetches count as page reads. Static asset paths are excluded so normal page loading can complete. The database shares counters across replicas. The burst gate also rejects excess requests locally before reaching PostgreSQL. Keep volumetric traffic filtering at the public proxy or CDN.

Verified public read requests from Googlebot, OpenAI and Perplexity can skip the counters. The app checks each crawler's published IP ranges as well as its user agent and refreshes those ranges hourly. If a feed cannot be verified, its requests follow the normal limits. API, account and payment routes have no crawler exemption.

Supply environment variables through the local or deployment environment. [TODO] Deployment secret rotation and live configuration were outside this source inspection.

## Failure behavior
Gateway helpers enforce a timeout and checkout records an order before contacting the gateway. If a request fails before an authority is attached, the same checkout request ID returns a conflict instead of initiating another gateway request. The SMS handler waits for provider acceptance. The stale-order route checks `CRON_SECRET`, expires unpaid pending orders and deletes expired OTP records and rate-limit windows. [TODO] The production scheduler was not verified.

## Observability
OTP and gateway paths use console logging. [TODO] External monitoring and alert routing were not verified.

## Evidence
- [OTP handler](../../src/app/api/auth/send-otp/route.ts), [Zarinpal helper](../../src/lib/zarinpal.ts), [auth options](../../src/lib/auth.ts), [database client](../../src/lib/db.ts), [Compose](../../docker-compose.yml), [cron handler](../../src/app/api/cron/cancel-orders/route.ts).

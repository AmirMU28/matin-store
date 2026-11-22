# Coding conventions

## Naming
Use existing App Router route names. React component files such as `CheckoutForm.tsx`, `ProductCard.tsx` and `ImageGallery.tsx` use PascalCase. Functions and variables such as `generateMetadata`, `callbackUrl` and `phoneNumber` use camelCase. Library files include `rate-limit.ts` and `product.service.ts`.

## Formatting and linting
Use the ESLint configuration and TypeScript strict mode. Follow neighboring files for formatting. [TODO] No project formatter configuration identified.

## Imports and modules
`@/*` resolves to `src/*` in TypeScript. Next.js entry points use conventional named/default exports and HTTP handler verbs. Interactive components use the client directive where needed.

## Errors and logging
Handlers such as checkout return structured JSON errors and status codes. Detail pages such as product and explore use Next.js `notFound()`. Checkout and gateway helpers use console logging for failures.

## Testing conventions
The package manifest defines lint and build commands. [TODO] No first-party test naming, assertion or fixture convention identified. See [Testing](TESTING.md).

## Evidence
- [TypeScript config](../../tsconfig.json), [ESLint config](../../eslint.config.mjs), [Checkout form](../../src/app/checkout/CheckoutForm.tsx), [checkout handler](../../src/app/api/checkout/route.ts), [product detail](../../src/app/products/%5Bslug%5D/page.tsx).

# Technology stack

## Runtime summary
The npm package is `kalaye-khab-matin`. The application uses TypeScript with Next.js 16.3.1 and React 19.2.8. The Docker build and runtime use Node 22 Alpine. Compose declares PostgreSQL 15 Alpine.

## Production dependencies
- Web and authentication: Next.js, React, React DOM, NextAuth 4, NextAuth Prisma adapter, bcryptjs.
- Data and validation: Prisma Client 7, Prisma PostgreSQL adapter, pg, dotenv, Zod, Zustand.
- UI and content: Base UI, Radix Dialog and Slot, shadcn, Tiptap React/PM/Starter Kit/Link, DOMPurify and its types, Lucide, Recharts, clsx, class-variance-authority, tailwind-merge, tailwindcss-animate and tw-animate-css. Exact resolved versions live in the npm lockfile.

## Development toolchain
TypeScript 5, ESLint 9 with Next.js presets, Tailwind 4 with PostCSS, Prisma CLI and Node/React/bcrypt typings.

## Key commands
`npm run dev` runs Next.js locally, `npm run lint` runs ESLint, `npm run build` builds the app, and `npm run start` starts the built app. See [Testing](TESTING.md) for setup and checks. The container runs the standalone `server.js`.

## Environment and config
Next standalone output is configured in `next.config.ts`. Set up PostgreSQL and `DATABASE_URL` before exercising database-backed routes. See [Integrations](INTEGRATIONS.md) for service configuration.

## Evidence
- [Manifest](../../package.json), [lockfile](../../package-lock.json), [Next config](../../next.config.ts), [Dockerfile](../../Dockerfile), [Compose](../../docker-compose.yml).

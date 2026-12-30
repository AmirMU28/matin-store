<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Matin Store codebase

When resuming the search, variant SEO and checkout work, read the [handoff and open checklist](docs/codebase/HANDOFF.md) first. Verify the branch and working tree before relying on the snapshot.

Start with [Architecture](docs/codebase/ARCHITECTURE.md) for sign-in, checkout, payment and metadata flows. See [Structure](docs/codebase/STRUCTURE.md) for the public route map.

- [Stack and setup](docs/codebase/STACK.md)
- [Coding conventions](docs/codebase/CONVENTIONS.md)
- [External integrations](docs/codebase/INTEGRATIONS.md)
- [Verification commands and manual checks](docs/codebase/TESTING.md)
- [Security, SEO and performance review starting points](docs/codebase/CONCERNS.md)

Check the current source when reviewing a change. Update the relevant guide when a route, integration, or verification command changes.

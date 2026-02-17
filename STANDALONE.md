# Self-contained standalone image (two binaries: kan + kan-migrate)

## Can you use Deno to compile this project to a binary?

**No.** This repo is a **Node.js/pnpm** monorepo (Next.js + Drizzle). Deno’s `deno compile` only produces executables for code that runs on the **Deno runtime**. It does not bundle or compile Node.js apps or Next.js.

This Dockerfile uses **Bun** to compile both binaries (Deno cannot compile Node):

- **kan**: Next.js standalone server compiled from `standalone/apps/web/server.js` (Bun compile). Resolves modules from `standalone/node_modules`; serves static files from `standalone/.next/static` and `standalone/public` (these directories are copied into the image).
- **kan-migrate**: Migration runner compiled from `scripts/migrate.mts`.

The **default** build produces a **Google distroless** image containing only these two binaries plus the required asset directories (standalone tree and migrations). No Node, no pnpm, no shell.

## Build

Use the **kan directory** as the build context:

```bash
cd kan
docker build -f Dockerfile.standalone -t kan:standalone .
```

- **Default** (no `--target`): **Distroless** image with two binaries (`runner-distroless`).
- **Debian + entrypoint script**: `docker build --target runner -f Dockerfile.standalone -t kan:standalone .`

## How to run (distroless image – default)

The distroless image has **no shell**; you choose the binary by overriding the command.

| Goal | Command |
|------|---------|
| **Start the web server** (default) | `docker run --rm -p 3000:3000 kan:standalone` |
| **Only run migrations** | `docker run --rm -e POSTGRES_URL="postgres://..." kan:standalone /app/kan-migrate` |
| **Migrate then start** | Run a migrate job first, then start the server (e.g. in Kubernetes: init container + main container). |

### Examples (distroless)

```bash
# Start server (default CMD is /app/standalone/apps/web/kan)
docker run --rm -p 3000:3000 kan:standalone

# Run migrations only (override CMD)
docker run --rm -e POSTGRES_URL="postgres://..." kan:standalone /app/kan-migrate
```

## How to run (Debian runner with entrypoint script)

If you built with `--target runner`, the image has a shell and an entrypoint that supports `migrate`, `start`, or default (migrate then start). See the table in the previous section for the same three behaviors via `docker run ... kan:standalone`, `... migrate`, `... start`.

## What’s in the distroless image

- **Two binaries only**: `/app/standalone/apps/web/kan` (web server), `/app/kan-migrate` (migrations).
- **Standalone tree** under `/app/standalone/`: `node_modules`, `apps/web/.next/static`, `apps/web/.next/server`, `apps/web/public` (kan binary reads these at runtime).
- **Migrations**: `/app/migrations` (for `kan-migrate` and for the app when using PGLite with `MIGRATIONS_FOLDER=/app/migrations`).
- **Base**: `gcr.io/distroless/base-debian12:nonroot` (no shell, no package manager).

## Local migration script

You can run the migration script with Node or compile it with Bun:

```bash
cd kan && MIGRATIONS_FOLDER=./packages/db/migrations POSTGRES_URL="postgres://..." node scripts/migrate.mts
# or
cd kan && bun add drizzle-orm pg && bun build scripts/migrate.mts --compile --outfile kan-migrate && ./kan-migrate
```

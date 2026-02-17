# Self-contained standalone image (no Deno, no pnpm in final image)

## Can you use Deno to compile this project to a binary?

**No.** This repo is a **Node.js/pnpm** monorepo (Next.js + Drizzle). Deno’s `deno compile` only produces executables for code that runs on the **Deno runtime**. It does not bundle or compile Node.js apps or Next.js, so Deno cannot produce a single static binary for this codebase.

This Dockerfile instead:

- Builds **Next.js in standalone mode** and runs it with **Node** (no pnpm in the final image).
- Uses **Bun** to compile the **migration runner** into a single binary (`kan-migrate`), so you get one real binary (migrations) and one Node-based server (web app).

## Build

Use the **kan directory** as the build context (so `scripts/` and the monorepo are available):

```bash
cd kan
docker build -f Dockerfile.standalone -t kan:standalone .
```

Do not use the parent directory as context: `turbo prune` does not include `scripts/` in its output, and the entrypoint is copied from the context.

## How to run: migrate vs start

The image entrypoint supports three behaviors:

| Goal | Command | Notes |
|------|---------|--------|
| **Run migrations then start the app** (default) | `docker run ... kan:standalone` or `docker run ... kan:standalone --` | If `POSTGRES_URL` is set, runs `kan-migrate` then starts the Next server. |
| **Only run migrations** | `docker run -e POSTGRES_URL=... kan:standalone migrate` | Runs the `kan-migrate` binary and exits. |
| **Only start the app** (no migrate) | `docker run ... kan:standalone start` | Starts the Next.js server only. |

### Examples

```bash
# Migrate then start (typical production)
docker run --rm -p 3000:3000 -e POSTGRES_URL="postgres://..." kan:standalone

# Only run migrations (e.g. in CI or init job)
docker run --rm -e POSTGRES_URL="postgres://..." kan:standalone migrate

# Only start the web server (e.g. after migrations ran in another container)
docker run --rm -p 3000:3000 kan:standalone start
```

Migrations read from `POSTGRES_URL` and apply SQL from `/app/migrations` (set via `MIGRATIONS_FOLDER` if you override it).

## What’s in the image

- **Node** (no pnpm, no Bun in the final stage).
- **Next.js standalone server**: `node /app/standalone/apps/web/server.js`.
- **Migration binary**: `/app/kan-migrate` (Bun-compiled from `scripts/migrate.mts`).
- **Migrations**: `/app/migrations` (from `packages/db/migrations`).

The migration runner script is also usable outside Docker with Node:

```bash
cd kan && MIGRATIONS_FOLDER=./packages/db/migrations POSTGRES_URL="postgres://..." node scripts/migrate.mts
```

Or compile it yourself with Bun:

```bash
cd kan && bun add drizzle-orm pg && bun build scripts/migrate.mts --compile --outfile kan-migrate
./kan-migrate  # needs POSTGRES_URL and optionally MIGRATIONS_FOLDER
```

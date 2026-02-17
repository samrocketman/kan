#!/usr/bin/env node
/**
 * Programmatic Drizzle migration runner for PostgreSQL.
 * Reads POSTGRES_URL and runs migrations from MIGRATIONS_FOLDER.
 * Use as: node scripts/migrate.mts  OR  ./kan-migrate (when compiled with Bun)
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const connectionString = process.env.POSTGRES_URL;
if (!connectionString) {
  console.error("POSTGRES_URL is not set. Skipping migrations.");
  process.exit(0);
}

const migrationsFolder =
  process.env.MIGRATIONS_FOLDER ||
  path.resolve(__dirname, "../packages/db/migrations");

const pool = new Pool({ connectionString, max: 1 });
const db = drizzle(pool);

try {
  await migrate(db, { migrationsFolder });
  console.log("Migrations completed.");
} catch (err) {
  console.error("Migration failed:", err);
  process.exit(1);
} finally {
  await pool.end();
}

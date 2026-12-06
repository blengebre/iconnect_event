import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Keep one model definition while supporting local SQLite and hosted PostgreSQL.
const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
const productionSchema = new URL("../prisma/schema.production.prisma", import.meta.url);
await writeFile(productionSchema, schema.replace('provider = "sqlite"', 'provider = "postgresql"'));
execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "generate", "--schema", fileURLToPath(productionSchema)], { stdio: "inherit" });

// On Vercel, bring the database schema up to date before the build so new code
// never runs against old tables. `db push` only applies changes that keep data;
// anything that would drop data fails here and stops the deploy instead.
// Set SKIP_DB_PUSH=1 in the project's environment variables to turn this off.
if (process.env.VERCEL && !process.env.SKIP_DB_PUSH) {
  // Schema changes need a direct connection; Neon's integration also provides one without the pooler.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL;
  if (!url) {
    console.warn(`No DATABASE_URL in the ${process.env.VERCEL_ENV ?? ""} environment; skipping the database schema update.`);
  } else {
    console.log(`Updating the ${process.env.VERCEL_ENV ?? ""} database schema…`);
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate", "--schema", fileURLToPath(productionSchema)], {
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: url },
    });
  }
}

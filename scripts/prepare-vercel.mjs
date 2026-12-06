import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Keep one model definition while supporting local SQLite and hosted PostgreSQL.
const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
const productionSchema = new URL("../prisma/schema.production.prisma", import.meta.url);
await writeFile(productionSchema, schema.replace('provider = "sqlite"', 'provider = "postgresql"'));
execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "generate", "--schema", fileURLToPath(productionSchema)], { stdio: "inherit" });
// Idempotent SQL the server applies on start (src/lib/ensure-schema.ts), regenerated so it always matches the schema.
execFileSync(process.execPath, [fileURLToPath(new URL("./schema-sql.mjs", import.meta.url))], { stdio: "inherit" });


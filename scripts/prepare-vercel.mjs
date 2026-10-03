import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Keep one model definition while supporting local SQLite and hosted PostgreSQL.
const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
const productionSchema = new URL("../prisma/schema.production.prisma", import.meta.url);
await writeFile(productionSchema, schema.replace('provider = "sqlite"', 'provider = "postgresql"'));
execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "generate", "--schema", fileURLToPath(productionSchema)], { stdio: "inherit" });

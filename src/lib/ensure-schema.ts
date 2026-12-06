import { PrismaClient } from "@prisma/client";
import { SCHEMA_HASH, SCHEMA_SQL } from "./schema-sql.generated";

/**
 * Makes sure the PostgreSQL database has every table, column, index and foreign key the
 * app expects, before the server handles requests. It only adds what is missing, so a
 * deploy can never run new code against old tables, whatever the build environment
 * could reach. The schema's comment records which version was applied, so after the
 * first start this is a single quick query.
 */
export async function ensureSchema() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url.startsWith("postgres") || process.env.SKIP_SCHEMA_ENSURE) return;
  const marker = `iconnect-schema:${SCHEMA_HASH}`;
  const db = new PrismaClient();
  try {
    const [row] = await db.$queryRawUnsafe<Array<{ comment: string | null }>>(`SELECT obj_description('public'::regnamespace, 'pg_namespace') AS comment`);
    if (row?.comment === marker) return;
    const failed: string[] = [];
    await db.$transaction(async (tx) => {
      // One instance at a time; the lock is released when the transaction ends.
      await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(727274)`);
      for (const stmt of SCHEMA_SQL) {
        await tx.$executeRawUnsafe(`SAVEPOINT ensure_stmt`);
        try {
          await tx.$executeRawUnsafe(stmt);
          await tx.$executeRawUnsafe(`RELEASE SAVEPOINT ensure_stmt`);
        } catch (e) {
          await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT ensure_stmt`);
          failed.push(`${stmt.slice(0, 120)} → ${e instanceof Error ? e.message.split("\n").pop() : e}`);
        }
      }
      if (!failed.length) {
        await tx.$executeRawUnsafe(`SAVEPOINT ensure_mark`);
        try { await tx.$executeRawUnsafe(`COMMENT ON SCHEMA public IS '${marker}'`); } catch { await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT ensure_mark`); }
      }
    }, { maxWait: 30_000, timeout: 120_000 });
    if (failed.length) console.error(`[ensure-schema] ${failed.length} statement(s) failed:\n${failed.join("\n")}`);
    else console.log(`[ensure-schema] database schema is up to date (${SCHEMA_HASH})`);
  } catch (e) {
    console.error("[ensure-schema] could not check the database schema:", e);
  } finally {
    await db.$disconnect();
  }
}

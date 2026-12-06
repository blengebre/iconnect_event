// Runs once when each server instance starts, before it handles requests.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureSchema } = await import("./lib/ensure-schema");
    await ensureSchema();
  }
}

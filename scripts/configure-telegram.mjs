const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const base = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");

if (!token || !secret || !base) throw new Error("Set TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, and NEXT_PUBLIC_APP_URL first.");
if (!base.startsWith("https://")) throw new Error("NEXT_PUBLIC_APP_URL must be an HTTPS production URL.");

async function telegram(method, body) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(`${method} failed: ${result.description || response.statusText}`);
  return result.result;
}

await telegram("setWebhook", {
  url: `${base}/api/telegram/webhook`,
  secret_token: secret,
  allowed_updates: ["message"],
});
await telegram("setMyCommands", { commands: [
  { command: "events", description: "See your upcoming events" },
  { command: "help", description: "How the iConnect bot works" },
  { command: "stop", description: "Pause event reminders" },
  { command: "unlink", description: "Disconnect your Telegram account" },
] });
console.log("Telegram webhook and bot commands configured.");

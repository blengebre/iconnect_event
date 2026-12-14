import "server-only";

export type TelegramButton = { text: string; url: string };

export function telegramDateRange(start: Date, end: Date) {
  const format = new Intl.DateTimeFormat("en-ET", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });
  return `${format.format(start)} – ${format.format(end)} EAT`;
}

export class TelegramApiError extends Error {
  constructor(message: string, readonly code?: number) {
    super(message);
  }
}

export async function sendTelegramMessage(chatId: string, text: string, button?: TelegramButton) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Telegram bot is not configured.");
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: text.slice(0, 4000),
      ...(button ? { reply_markup: { inline_keyboard: [[button]] } } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const result = await response.json().catch(() => null) as { ok?: boolean; description?: string; error_code?: number } | null;
  if (!response.ok || !result?.ok) throw new TelegramApiError(result?.description || "Telegram could not deliver the message.", result?.error_code);
}

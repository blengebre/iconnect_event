import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/utils";
import { sendTelegramMessage, telegramDateRange } from "@/lib/telegram";

type TelegramMessage = {
  text?: string;
  chat?: { id?: number | string; type?: string };
  from?: { first_name?: string; username?: string };
};

function validSecret(received: string | null, expected: string) {
  if (!received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function reply(chatId: string, text: string, button?: { text: string; url: string }) {
  try { await sendTelegramMessage(chatId, text, button); }
  catch (error) { console.error("Telegram reply failed", error instanceof Error ? error.message : "unknown error"); }
}

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Telegram is not configured." }, { status: 503 });
  if (!validSecret(request.headers.get("x-telegram-bot-api-secret-token"), secret)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const update = await request.json().catch(() => null) as { message?: TelegramMessage } | null;
  const message = update?.message;
  const chatId = message?.chat?.id;
  const text = message?.text?.trim() ?? "";
  if (chatId === undefined || !text) return Response.json({ ok: true });
  const chat = String(chatId);
  if (message?.chat?.type !== "private") {
    await reply(chat, "For your privacy, connect with iConnect in a private chat with this bot.");
    return Response.json({ ok: true });
  }

  const command = text.match(/^\/(start|help|events|stop|unlink)(?:@[\w_]+)?(?:\s+(.+))?$/i);
  if (!command) {
    await reply(chat, "Try /events to see your upcoming events, or /help for bot commands.");
    return Response.json({ ok: true });
  }

  const name = command[1].toLowerCase();
  const argument = command[2]?.trim();
  if (name === "start" && argument) {
    const codeHash = createHash("sha256").update(argument).digest("hex");
    const link = await db.telegramLinkCode.findUnique({ where: { codeHash } });
    if (!link || link.expiresAt <= new Date()) {
      await reply(chat, "That link has expired. Create a fresh Telegram link in iConnect Settings.", { text: "Open Settings", url: appUrl("/me/settings") });
      return Response.json({ ok: true });
    }
    const existing = await db.telegramAccount.findUnique({ where: { chatId: chat } });
    if (existing && existing.userId !== link.userId) {
      await reply(chat, "This Telegram account is already connected to a different iConnect account. Unlink it there first.");
      return Response.json({ ok: true });
    }
    await db.$transaction(async (tx) => {
      const current = await tx.telegramLinkCode.findUnique({ where: { id: link.id } });
      if (!current || current.expiresAt <= new Date()) throw new Error("Telegram link expired.");
      await tx.telegramAccount.upsert({
        where: { userId: link.userId },
        create: { userId: link.userId, chatId: chat, username: message?.from?.username ?? null, firstName: message?.from?.first_name ?? null },
        update: { chatId: chat, username: message?.from?.username ?? null, firstName: message?.from?.first_name ?? null, notificationsEnabled: true, linkedAt: new Date() },
      });
      await tx.telegramLinkCode.delete({ where: { id: link.id } });
    });
    await reply(chat, `You're connected, ${message?.from?.first_name || "friend"}! Use /events to see what you're attending. Opt out of reminders any time with /stop.`);
    return Response.json({ ok: true });
  }

  const account = await db.telegramAccount.findUnique({ where: { chatId: chat } });
  if (name === "start" || name === "help") {
    if (account) {
      await reply(chat, "I can show your upcoming events and send opt-in reminders with people worth meeting.\n\n/events — your upcoming events\n/stop — pause reminders\n/unlink — disconnect Telegram", { text: "Open iConnect", url: appUrl("/home") });
    } else {
      await reply(chat, "Connect your Telegram account from iConnect Settings to get event reminders and match suggestions.", { text: "Open Settings", url: appUrl("/me/settings") });
    }
    return Response.json({ ok: true });
  }
  if (!account) {
    await reply(chat, "Connect your Telegram account from iConnect Settings first.", { text: "Open Settings", url: appUrl("/me/settings") });
    return Response.json({ ok: true });
  }
  if (name === "stop") {
    await db.telegramAccount.update({ where: { userId: account.userId }, data: { notificationsEnabled: false } });
    await reply(chat, "Reminders are paused. You can resume them in iConnect Settings.");
    return Response.json({ ok: true });
  }
  if (name === "unlink") {
    await db.telegramAccount.delete({ where: { userId: account.userId } });
    await db.telegramLinkCode.deleteMany({ where: { userId: account.userId } });
    await reply(chat, "Telegram has been disconnected from your iConnect account.");
    return Response.json({ ok: true });
  }

  const events = await db.attendance.findMany({
    where: { userId: account.userId, event: { isPublished: true, startsAt: { gte: new Date() } } },
    include: { event: { select: { title: true, slug: true, startsAt: true, endsAt: true, venue: true, city: true } } },
    orderBy: { event: { startsAt: "asc" } },
    take: 5,
  });
  if (!events.length) {
    await reply(chat, "You don't have any upcoming events yet. Explore events in iConnect.", { text: "Explore events", url: appUrl("/explore") });
    return Response.json({ ok: true });
  }
  for (const { event } of events) {
    await reply(chat, `${event.title}\n${telegramDateRange(event.startsAt, event.endsAt)}\n${event.venue}, ${event.city}`, { text: "Open event", url: appUrl(`/e/${event.slug}`) });
  }
  return Response.json({ ok: true });
}

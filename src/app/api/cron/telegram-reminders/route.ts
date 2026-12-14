import { db } from "@/lib/db";
import { appUrl } from "@/lib/utils";
import { rankMutual, toMatchProfile } from "@/lib/matching";
import { getAttendees } from "@/lib/events";
import { sendTelegramMessage, TelegramApiError, telegramDateRange } from "@/lib/telegram";

const HOUR = 60 * 60_000;

function authorized(request: Request, secret: string) {
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

async function deliverOnce(userId: string, chatId: string, eventId: string, kind: "pre" | "post", text: string, slug: string) {
  try {
    await db.telegramDelivery.create({ data: { userId, eventId, kind } });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") return "skipped" as const;
    throw error;
  }
  const path = kind === "pre" ? `/e/${slug}/matches` : `/e/${slug}/questions?tab=room`;
  try {
    await sendTelegramMessage(chatId, text, { text: kind === "pre" ? "See your matches" : "Post a follow-up", url: appUrl(path) });
    return "sent" as const;
  } catch (error) {
    await db.telegramDelivery.deleteMany({ where: { userId, eventId, kind } });
    if (error instanceof TelegramApiError && error.code === 403) {
      await db.telegramAccount.updateMany({ where: { userId }, data: { notificationsEnabled: false } });
    }
    return "failed" as const;
  }
}

export async function GET(request: Request) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return Response.json({ ok: true, disabled: true });
  const secret = process.env.CRON_SECRET;
  if (!secret || !authorized(request, secret)) return Response.json({ error: "Unauthorized." }, { status: 401 });

  const now = new Date();
  const [upcoming, justEnded] = await Promise.all([
    db.event.findMany({ where: { isPublished: true, startsAt: { gte: new Date(now.getTime() + 12 * HOUR), lt: new Date(now.getTime() + 36 * HOUR) } }, select: { id: true, slug: true, title: true, startsAt: true, endsAt: true, venue: true, city: true } }),
    db.event.findMany({ where: { isPublished: true, endsAt: { gte: new Date(now.getTime() - 36 * HOUR), lt: new Date(now.getTime() - 12 * HOUR) } }, select: { id: true, slug: true, title: true } }),
  ]);
  let sent = 0;
  let failed = 0;

  for (const event of upcoming) {
    const linked = await db.telegramAccount.findMany({
      where: { notificationsEnabled: true, user: { attendances: { some: { eventId: event.id } } } },
      include: { user: { include: { attendances: { where: { eventId: event.id }, take: 1 } } } },
    });
    if (!linked.length) continue;
    const attendees = await getAttendees(event.id);
    for (const account of linked) {
      const attendance = account.user.attendances[0];
      const me = toMatchProfile(account.user, attendance);
      const suggestions = rankMutual(me, attendees.filter((a) => a.userId !== account.userId).map((a) => toMatchProfile(a.user, a))).slice(0, 2);
      const byId = new Map(attendees.map((a) => [a.userId, a.user]));
      const people = suggestions.map((match) => {
        const profile = byId.get(match.userId);
        return profile ? `${profile.name}: ${match.reasons[0]}` : "";
      }).filter(Boolean);
      const intro = people.length ? `\n\nPeople worth meeting:\n${people.join("\n")}` : "";
      const message = `Coming up: ${event.title}\n${telegramDateRange(event.startsAt, event.endsAt)} · ${event.venue}, ${event.city}${intro}`;
      const result = await deliverOnce(account.userId, account.chatId, event.id, "pre", message, event.slug);
      if (result === "sent") sent++;
      if (result === "failed") failed++;
    }
  }

  for (const event of justEnded) {
    const linked = await db.telegramAccount.findMany({
      where: { notificationsEnabled: true, user: { attendances: { some: { eventId: event.id } } } },
      select: { userId: true, chatId: true },
    });
    for (const account of linked) {
      const message = `Thanks for being part of ${event.title}. What will you follow up on, or what help can you offer? Share it on the event room board.`;
      const result = await deliverOnce(account.userId, account.chatId, event.id, "post", message, event.slug);
      if (result === "sent") sent++;
      if (result === "failed") failed++;
    }
  }

  return Response.json({ ok: true, sent, failed, upcomingEvents: upcoming.length, endedEvents: justEnded.length });
}

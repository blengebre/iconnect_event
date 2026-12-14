"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

function hashCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export async function createTelegramLink() {
  const user = await requireUser();
  const username = (process.env.TELEGRAM_BOT_USERNAME || "iConnectEventbot").replace(/^@/, "");
  if (!process.env.TELEGRAM_BOT_TOKEN) return { error: "Telegram linking is not configured yet." };
  const code = randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 10 * 60_000);
  await db.telegramLinkCode.upsert({
    where: { userId: user.id },
    create: { userId: user.id, codeHash: hashCode(code), expiresAt },
    update: { codeHash: hashCode(code), expiresAt },
  });
  return { url: `https://t.me/${username}?start=${code}` };
}

export async function setTelegramNotifications(enabled: boolean) {
  const user = await requireUser();
  await db.telegramAccount.updateMany({ where: { userId: user.id }, data: { notificationsEnabled: enabled } });
  revalidatePath("/me/settings");
}

export async function unlinkTelegram() {
  const user = await requireUser();
  await db.telegramAccount.deleteMany({ where: { userId: user.id } });
  await db.telegramLinkCode.deleteMany({ where: { userId: user.id } });
  revalidatePath("/me/settings");
}

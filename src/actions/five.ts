"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

/** Swap one of "your 5 to meet" for the next best person. */
export async function swapPick(eventId: string, targetId: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await requireUser();
  const pick = await db.meetPick.findUnique({
    where: { eventId_userId_targetId: { eventId, userId: user.id, targetId } },
    include: { event: { select: { slug: true, endsAt: true } } },
  });
  if (!pick || pick.status !== "ACTIVE") return { error: "That pick is already gone." };
  if (pick.event.endsAt < new Date()) return { error: "This event has ended." };
  await db.meetPick.update({ where: { id: pick.id }, data: { status: "SKIPPED" } });
  revalidatePath(`/e/${pick.event.slug}`, "layout");
  revalidatePath("/home");
  return { ok: true };
}

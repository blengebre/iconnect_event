"use server";

import { requireUser } from "@/lib/auth";
import { markRead, markAllRead } from "@/lib/notifications";
import { revalidatePath } from "next/cache";

export async function markNotificationsRead(ids: string[]) {
  const user = await requireUser();
  await markRead(user.id, ids);
  revalidatePath("/notifications");
  revalidatePath("/home");
}

export async function markAllNotificationsRead() {
  const user = await requireUser();
  await markAllRead(user.id);
  revalidatePath("/notifications");
  revalidatePath("/home");
}

"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser, safeNext } from "@/lib/auth";
import { saveImage } from "@/lib/upload";
import { STATUSES, parseSO } from "@/lib/constants";

const listField = z.string().transform((s) => { try { const v = JSON.parse(s); return Array.isArray(v) ? v.map(String).slice(0, 30) : []; } catch { return []; } });
const optionalUrl = z.string().trim().transform((s) => (s && !/^https?:\/\//i.test(s) ? `https://${s}` : s)).pipe(z.string().url().or(z.literal(""))).optional();

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  headline: z.string().trim().max(120).optional(),
  title: z.string().trim().max(80).optional(),
  company: z.string().trim().max(80).optional(),
  city: z.string().trim().max(60).optional(),
  industry: z.string().trim().max(60).optional(),
  bio: z.string().trim().max(600).optional(),
  status: z.enum(STATUSES.map((s) => s.id) as [string, ...string[]]).default("NETWORKING"),
  interests: listField,
  skills: listField,
  roles: listField,
  lookingFor: listField,
  seeking: z.string().optional().transform((s) => parseSO(s)),
  offering: z.string().optional().transform((s) => parseSO(s)),
  linkedin: optionalUrl,
  website: optionalUrl,
  twitter: z.string().trim().max(60).optional(),
  phone: z.string().trim().max(30).optional(),
});

export type ProfileState = { error?: string; ok?: boolean };

export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const raw = Object.fromEntries(Array.from(formData.entries()).filter(([k]) => k !== "image" && k !== "next"));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  let image: string | undefined;
  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    try { image = (await saveImage(file, "avatar")) ?? undefined; } catch (e) { return { error: (e as Error).message }; }
  }

  const d = parsed.data;
  await db.user.update({
    where: { id: user.id },
    data: {
      name: d.name, headline: d.headline || null, title: d.title || null, company: d.company || null, city: d.city || null,
      industry: d.industry || null, bio: d.bio || null, status: d.status,
      interests: JSON.stringify(d.interests), skills: JSON.stringify(d.skills), roles: JSON.stringify(d.roles), lookingFor: JSON.stringify(d.lookingFor),
      seeking: JSON.stringify(d.seeking.map((x) => ({ c: x.c, t: x.t.trim() }))), offering: JSON.stringify(d.offering.map((x) => ({ c: x.c, t: x.t.trim() }))),
      linkedin: d.linkedin || null, website: d.website || null, twitter: d.twitter || null, phone: d.phone || null,
      onboarded: true, ...(image ? { image } : {}),
    },
  });
  revalidatePath("/", "layout");
  const next = formData.get("next");
  if (typeof next === "string" && next) redirect(safeNext(next));
  return { ok: true };
}

export async function setStatus(status: string) {
  const user = await requireUser();
  if (!STATUSES.some((s) => s.id === status)) return;
  await db.user.update({ where: { id: user.id }, data: { status } });
  revalidatePath("/", "layout");
}

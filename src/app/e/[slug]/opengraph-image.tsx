import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { formatEventDate } from "@/lib/utils";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await db.event.findUnique({ where: { slug }, include: { _count: { select: { attendances: true } } } });
  if (!event) return new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", background: "#111", color: "#fff", alignItems: "center", justifyContent: "center", fontSize: 48 }}>iConnect</div>, size);

  let bg = "";
  try {
    if (event.coverImage.startsWith("https://") && new URL(event.coverImage).hostname.endsWith(".public.blob.vercel-storage.com")) {
      bg = event.coverImage;
    } else {
    const base = path.basename(event.coverImage);
    const rel = event.coverImage.startsWith("/uploads/") ? path.join(process.cwd(), "uploads", base) : path.join(process.cwd(), "public", "images", "covers", base);
    bg = `data:image/jpeg;base64,${(await readFile(rel)).toString("base64")}`;
    }
  } catch {}

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", fontFamily: "sans-serif", background: "#111" }}>
        {bg && <img src={bg} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.05) 20%, rgba(0,0,0,0.85) 100%)" }} />
        <div style={{ position: "absolute", left: 64, right: 64, bottom: 56, display: "flex", flexDirection: "column", color: "white" }}>
          <div style={{ fontSize: 26, opacity: 0.9, marginBottom: 12 }}>{`${formatEventDate(event.startsAt, event.endsAt)} · ${event.venue}, ${event.city}`}</div>
          <div style={{ fontSize: event.title.length > 40 ? 56 : 68, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>{event.title}</div>
          {event.tagline && <div style={{ fontSize: 28, opacity: 0.85, marginTop: 14 }}>{event.tagline.slice(0, 90)}</div>}
          <div style={{ display: "flex", alignItems: "center", marginTop: 28, fontSize: 24 }}>
            <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.18)", borderRadius: 999, padding: "10px 22px" }}>{`${event._count.attendances} going · Join on iConnect`}</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}

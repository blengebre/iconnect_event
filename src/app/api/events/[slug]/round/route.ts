import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";

/** The current circles round and its timer, so open pages can notice when the host starts a new round. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await db.event.findUnique({ where: { slug }, select: { circlesEnabled: true, circleRound: true, circleRoundEndsAt: true } });
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(
    { on: event.circlesEnabled, round: event.circleRound, endsAt: event.circleRoundEndsAt?.toISOString() ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

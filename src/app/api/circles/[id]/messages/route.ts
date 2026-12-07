import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { circleAccess } from "@/lib/circles";
import { markGroupRead } from "@/lib/groups";

/** New messages in a circle's chat since `after`. Members and the host only. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!(await circleAccess(id, user.id))) return NextResponse.json({ error: "Not in this circle" }, { status: 403 });
  const after = req.nextUrl.searchParams.get("after");
  const rows = await db.circleMessage.findMany({
    where: { circleId: id, ...(after ? { createdAt: { gt: new Date(after) } } : {}) },
    orderBy: { createdAt: "asc" },
    take: 200,
  });
  // Someone polling a chat is reading it.
  if (rows.length) await markGroupRead(id, user.id);
  return NextResponse.json({ messages: rows.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString() })) });
}

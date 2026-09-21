import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const withId = req.nextUrl.searchParams.get("with");
  const after = req.nextUrl.searchParams.get("after");
  if (!withId) return NextResponse.json({ error: "Missing 'with'" }, { status: 400 });

  const messages = await db.message.findMany({
    where: {
      OR: [{ senderId: user.id, recipientId: withId }, { senderId: withId, recipientId: user.id }],
      ...(after ? { createdAt: { gt: new Date(after) } } : {}),
    },
    orderBy: { createdAt: "asc" },
    take: 200,
  });
  // Mark incoming as read
  await db.message.updateMany({ where: { senderId: withId, recipientId: user.id, readAt: null }, data: { readAt: new Date() } });
  return NextResponse.json({ messages: messages.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString() })) });
}

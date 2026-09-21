import QRCode from "qrcode";
import type { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const text = req.nextUrl.searchParams.get("text") || "";
  const size = Math.min(2048, Math.max(128, Number(req.nextUrl.searchParams.get("size") || 512)));
  if (!text || text.length > 2000) return new Response("Bad request", { status: 400 });
  const buf = await QRCode.toBuffer(text, { width: size, margin: 2, errorCorrectionLevel: "M" });
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
}

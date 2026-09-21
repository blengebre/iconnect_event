import type { NextRequest } from "next/server";
import { startOAuth } from "@/lib/oauth";
export async function GET(req: NextRequest) { return startOAuth("linkedin", req); }

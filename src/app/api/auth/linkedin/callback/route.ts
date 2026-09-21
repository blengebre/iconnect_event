import type { NextRequest } from "next/server";
import { finishOAuth } from "@/lib/oauth";
export async function GET(req: NextRequest) { return finishOAuth("linkedin", req); }

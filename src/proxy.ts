import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/home", "/me", "/messages", "/meetups", "/connections", "/events/new", "/dashboard", "/onboarding"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = req.cookies.has("ic_session");
  if (!hasSession && PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next|api|images|uploads|favicon.ico).*)"] };

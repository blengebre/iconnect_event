import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { db } from "./db";
import { createSession, safeNext } from "./auth";
import { appUrl } from "./utils";

export type Provider = "google" | "linkedin";

const providers: Record<Provider, { authUrl: string; tokenUrl: string; userInfoUrl: string; scope: string; idEnv: string; secretEnv: string; extra?: Record<string, string> }> = {
  google: {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://www.googleapis.com/oauth2/v3/userinfo",
    scope: "openid email profile",
    idEnv: "GOOGLE_CLIENT_ID", secretEnv: "GOOGLE_CLIENT_SECRET",
    extra: { prompt: "select_account" },
  },
  linkedin: {
    // "Sign In with LinkedIn using OpenID Connect"
    authUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    userInfoUrl: "https://api.linkedin.com/v2/userinfo",
    scope: "openid profile email",
    idEnv: "LINKEDIN_CLIENT_ID", secretEnv: "LINKEDIN_CLIENT_SECRET",
  },
};

export function providerConfigured(p: Provider) {
  return Boolean(process.env[providers[p].idEnv] && process.env[providers[p].secretEnv]);
}

export async function startOAuth(p: Provider, req: NextRequest) {
  const cfg = providers[p];
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  if (!providerConfigured(p)) return NextResponse.redirect(new URL(`/login?error=${p}&next=${encodeURIComponent(next)}`, req.url));
  const state = randomBytes(16).toString("hex");
  const jar = await cookies();
  jar.set("ic_oauth_state", state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  jar.set("ic_next", next, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  const params = new URLSearchParams({
    client_id: process.env[cfg.idEnv]!,
    redirect_uri: appUrl(`/api/auth/${p}/callback`),
    response_type: "code",
    scope: cfg.scope,
    state,
    ...(cfg.extra ?? {}),
  });
  return NextResponse.redirect(`${cfg.authUrl}?${params}`);
}

export async function finishOAuth(p: Provider, req: NextRequest) {
  const cfg = providers[p];
  const jar = await cookies();
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const next = safeNext(jar.get("ic_next")?.value);
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${p}_${reason}`, req.url));

  if (!code || !state || state !== jar.get("ic_oauth_state")?.value) return fail("state");
  jar.delete("ic_oauth_state");
  jar.delete("ic_next");

  const tokenRes = await fetch(cfg.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: process.env[cfg.idEnv]!, client_secret: process.env[cfg.secretEnv]!, redirect_uri: appUrl(`/api/auth/${p}/callback`), grant_type: "authorization_code" }),
  });
  if (!tokenRes.ok) return fail("token");
  const tokens = (await tokenRes.json()) as { access_token: string };

  const infoRes = await fetch(cfg.userInfoUrl, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
  if (!infoRes.ok) return fail("profile");
  const info = (await infoRes.json()) as { sub: string; email?: string; name?: string; given_name?: string; family_name?: string; picture?: string };
  if (!info.email) return fail("email");

  const email = info.email.toLowerCase();
  const name = info.name || [info.given_name, info.family_name].filter(Boolean).join(" ") || email.split("@")[0];
  const idField = p === "google" ? "googleId" : "linkedinId";
  const existing = await db.user.findFirst({ where: { OR: [{ [idField]: info.sub }, { email }] } });
  const user = existing
    ? await db.user.update({ where: { id: existing.id }, data: { [idField]: info.sub, emailVerified: true, image: existing.image ?? info.picture ?? null, name: existing.name || name } })
    : await db.user.create({ data: { email, [idField]: info.sub, emailVerified: true, name, image: info.picture ?? null } });

  await createSession(user.id);
  return NextResponse.redirect(new URL(user.onboarded ? next : `/onboarding?next=${encodeURIComponent(next)}`, req.url));
}

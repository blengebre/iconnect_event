"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession, generateCode, getCurrentUser, hashPassword, safeNext, verifyPassword } from "@/lib/auth";
import { emailConfigured, sendPasswordResetEmail, sendVerificationEmail } from "@/lib/email";

function emailUnavailable() {
  return process.env.NODE_ENV === "production" && !emailConfigured();
}
const emailUnavailableMessage = "Email delivery is not configured yet. Please contact the event organizer.";

export type AuthState = {
  error?: string;
  ok?: boolean;
  step?: "details" | "code";
  email?: string;
  devCode?: string;
  notice?: string;
};

const signupSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
});

async function issueCode(email: string, purpose: string, payload?: object, name?: string) {
  const code = generateCode();
  await db.verificationCode.deleteMany({ where: { email, purpose } });
  await db.verificationCode.create({
    data: { email, code, purpose, payload: payload ? JSON.stringify(payload) : null, expiresAt: new Date(Date.now() + 15 * 60_000) },
  });
  const res = await sendVerificationEmail(email, code, name);
  return res.delivered ? undefined : res.devCode;
}

export async function startSignup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (emailUnavailable()) return { error: emailUnavailableMessage };
  const parsed = signupSchema.safeParse({ name: formData.get("name"), email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { step: "details", error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing?.emailVerified) return { step: "details", error: "An account with this email already exists. Try logging in." };

  const passwordHash = await hashPassword(password);
  const devCode = await issueCode(email, "signup", { name, passwordHash }, name);
  return { step: "code", email, devCode };
}

export async function resendCode(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (emailUnavailable()) return { error: emailUnavailableMessage };
  const email = String(formData.get("email") || "").toLowerCase();
  const purpose = String(formData.get("purpose") || "signup");
  const last = await db.verificationCode.findFirst({ where: { email, purpose }, orderBy: { createdAt: "desc" } });
  if (!last) return { step: "details", error: "Start again — we couldn't find a pending code." };
  const code = generateCode();
  await db.verificationCode.update({ where: { id: last.id }, data: { code, expiresAt: new Date(Date.now() + 15 * 60_000) } });
  const res = purpose === "reset" ? await sendPasswordResetEmail(email, code) : await sendVerificationEmail(email, code);
  return { step: "code", email, devCode: res.delivered ? undefined : res.devCode, notice: "We sent a new code." };
}

const passwordSchema = z.string().min(8, "Use at least 8 characters").max(200);

/** Step 1 of password reset: always answers the same way so emails can't be enumerated. */
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (emailUnavailable()) return { error: emailUnavailableMessage };
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email) return { step: "details", error: "Enter your email." };
  const user = await db.user.findUnique({ where: { email } });
  let devCode: string | undefined;
  if (user) {
    const code = generateCode();
    await db.verificationCode.deleteMany({ where: { email, purpose: "reset" } });
    await db.verificationCode.create({ data: { email, code, purpose: "reset", expiresAt: new Date(Date.now() + 15 * 60_000) } });
    const res = await sendPasswordResetEmail(email, code, user.name);
    if (!res.delivered) devCode = res.devCode;
  }
  return { step: "code", email, devCode };
}

/** Step 2: code + new password. */
export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const code = String(formData.get("code") || "").replace(/\D/g, "");
  const pw = passwordSchema.safeParse(String(formData.get("password") || ""));
  if (!pw.success) return { step: "code", email, error: pw.error.issues[0].message };
  const rec = await db.verificationCode.findFirst({ where: { email, purpose: "reset" }, orderBy: { createdAt: "desc" } });
  if (!rec || rec.expiresAt < new Date()) return { step: "code", email, error: "That code expired. Request a new one." };
  if (rec.code !== code) return { step: "code", email, error: "That code doesn't match." };
  const user = await db.user.findUnique({ where: { email } });
  if (!user) return { step: "code", email, error: "Account not found." };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(pw.data), emailVerified: true } });
  await db.verificationCode.deleteMany({ where: { email, purpose: "reset" } });
  await db.session.deleteMany({ where: { userId: user.id } }); // log out other devices
  await createSession(user.id);
  redirect("/home?reset=1");
}

/** Signed-in users: change password from Settings. Users who signed up with Google/LinkedIn can set one here. */
export async function changePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Not signed in." };
  const current = String(formData.get("current") || "");
  const pw = passwordSchema.safeParse(String(formData.get("password") || ""));
  if (!pw.success) return { error: pw.error.issues[0].message };
  if (user.passwordHash && !(await verifyPassword(current, user.passwordHash))) return { error: "Current password is incorrect." };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(pw.data) } });
  return { ok: true, notice: user.passwordHash ? "Password changed." : "Password set. You can now log in with email too." }
}

export async function verifySignup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").toLowerCase();
  const code = String(formData.get("code") || "").replace(/\D/g, "");
  const next = safeNext(String(formData.get("next") || ""), "/onboarding");

  const rec = await db.verificationCode.findFirst({ where: { email, purpose: "signup" }, orderBy: { createdAt: "desc" } });
  if (!rec || rec.expiresAt < new Date()) return { step: "code", email, error: "That code expired. Request a new one." };
  if (rec.code !== code) return { step: "code", email, error: "That code doesn't match. Check your email and try again." };

  const payload = rec.payload ? (JSON.parse(rec.payload) as { name: string; passwordHash: string }) : null;
  const user = await db.user.upsert({
    where: { email },
    update: { emailVerified: true, ...(payload ? { name: payload.name, passwordHash: payload.passwordHash } : {}) },
    create: { email, emailVerified: true, name: payload?.name ?? email.split("@")[0], passwordHash: payload?.passwordHash },
  });
  await db.verificationCode.deleteMany({ where: { email } });
  await createSession(user.id);
  redirect(user.onboarded ? safeNext(next) : `/onboarding?next=${encodeURIComponent(next)}`);
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const next = safeNext(String(formData.get("next") || ""));
  if (!email || !password) return { step: "details", error: "Enter your email and password." };

  const user = await db.user.findUnique({ where: { email } });
  if (!user) return { step: "details", error: "We couldn't find an account with that email." };
  if (!user.passwordHash) return { step: "details", error: "This account uses Google sign-in. Continue with Google instead." };
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return { step: "details", error: "Incorrect password. Try again." };

  if (!user.emailVerified) {
    if (emailUnavailable()) return { error: emailUnavailableMessage };
    const devCode = await issueCode(email, "signup", undefined, user.name);
    return { step: "code", email, devCode, notice: "Please verify your email first — we just sent a code." };
  }
  await createSession(user.id);
  redirect(user.onboarded ? next : `/onboarding?next=${encodeURIComponent(next)}`);
}

export async function logout() {
  await destroySession();
  redirect("/");
}

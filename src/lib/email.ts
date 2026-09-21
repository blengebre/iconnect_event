import "server-only";
import { Resend } from "resend";
import { APP_NAME } from "./constants";

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

let client: Resend | null = null;
function resend() {
  if (!client) client = new Resend(process.env.RESEND_API_KEY);
  return client;
}

function layout(title: string, body: string) {
  return `
  <div style="background:#f7f3ec;padding:40px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#1c1714">
    <div style="max-width:480px;margin:0 auto;background:#fffdf9;border:1px solid rgba(60,40,20,.12);border-radius:16px;padding:36px 32px">
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:22px;letter-spacing:-.01em"><i style="color:#c4451c">i</i>Connect <span style="font-family:inherit;font-size:9px;letter-spacing:.3em;color:#6b625a;vertical-align:middle">EVENTS</span></div>
      <h1 style="font-family:Georgia,serif;font-weight:500;font-size:24px;margin:28px 0 8px">${title}</h1>
      ${body}
      <p style="font-size:12px;color:#a39a90;margin-top:32px">Sent by ${APP_NAME}. If you didn't request this, you can safely ignore this email.</p>
    </div>
  </div>`;
}

function codeBlock(code: string) {
  return `<div style="font-size:34px;letter-spacing:10px;font-weight:700;background:#f7f3ec;border-radius:12px;padding:18px 20px;text-align:center;margin:20px 0;font-family:ui-monospace,Menlo,monospace">${code}</div>`;
}

type SendResult = { delivered: true } | { delivered: false; devCode: string };

async function deliver(to: string, subject: string, text: string, html: string, code: string): Promise<SendResult> {
  if (!emailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email delivery is not configured. Please contact the event organizer.");
    }
    console.log(`\n[${APP_NAME}] Email to ${to} — ${subject}\n${text}\n`);
    return { delivered: false, devCode: code };
  }
  const from = process.env.EMAIL_FROM || "iConnect Events <onboarding@resend.dev>";
  const { error } = await resend().emails.send({ from, to, subject, text, html });
  if (error) throw new Error(error.message);
  return { delivered: true };
}

export async function sendVerificationEmail(to: string, code: string, name?: string) {
  const subject = `${code} is your ${APP_NAME} verification code`;
  const text = `Hi${name ? ` ${name}` : ""},\n\nYour verification code is ${code}. It expires in 15 minutes.`;
  const html = layout("Verify your email", `<p style="font-size:15px;line-height:1.6">Hi${name ? ` ${name}` : ""}, here's your verification code. It expires in 15 minutes.</p>${codeBlock(code)}`);
  return deliver(to, subject, text, html, code);
}

export async function sendPasswordResetEmail(to: string, code: string, name?: string) {
  const subject = `${code} is your ${APP_NAME} password reset code`;
  const text = `Hi${name ? ` ${name}` : ""},\n\nUse this code to reset your password: ${code}. It expires in 15 minutes.`;
  const html = layout("Reset your password", `<p style="font-size:15px;line-height:1.6">Hi${name ? ` ${name}` : ""}, enter this code on the reset page to choose a new password. It expires in 15 minutes.</p>${codeBlock(code)}`);
  return deliver(to, subject, text, html, code);
}

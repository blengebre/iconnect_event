import "server-only";
import { Resend } from "resend";
import { APP_NAME } from "./constants";
import { appUrl } from "./utils";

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

type SendResult = { delivered: true } | { delivered: false; devCode?: string };

async function deliver(to: string, subject: string, text: string, html: string, code?: string): Promise<SendResult> {
  if (!emailConfigured()) {
    if (process.env.NODE_ENV === "production") return { delivered: false };
    console.log(`\n[${APP_NAME}] Email to ${to} — ${subject}\n${text}\n`);
    return { delivered: false, ...(code ? { devCode: code } : {}) };
  }
  const from = process.env.EMAIL_FROM || "iConnect Events <onboarding@resend.dev>";
  const { error } = await resend().emails.send({ from, to, subject, text, html });
  if (error) throw new Error(error.message);
  return { delivered: true };
}

function button(href: string, label: string) {
  return `<a href="${href}" style="display:inline-block;background:#c4451c;color:#fff;font-weight:600;font-size:14px;text-decoration:none;border-radius:8px;padding:12px 24px;margin:16px 0">${label}</a>`;
}

function escHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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

// ---------------------------------------------------------------------------
// Transactional notification emails
// ---------------------------------------------------------------------------

export async function sendJoinNotificationEmail(
  organizerEmail: string,
  organizerName: string | null,
  guestName: string,
  eventTitle: string,
  eventSlug: string,
  attendeeCount: number,
) {
  const hi = organizerName ? ` ${escHtml(organizerName)}` : "";
  const subject = `${guestName} joined your event "${eventTitle}"`;
  const text = `Hi${organizerName ? ` ${organizerName}` : ""},\n\n${guestName} just registered for ${eventTitle}. You now have ${attendeeCount} attendee${attendeeCount === 1 ? "" : "s"}.`;
  const html = layout(
    "New attendee",
    `<p style="font-size:15px;line-height:1.6">Hi${hi}, <strong>${escHtml(guestName)}</strong> just registered for <strong>${escHtml(eventTitle)}</strong>.</p>` +
      `<p style="font-size:15px;line-height:1.6;color:#6b625a">You now have ${attendeeCount} attendee${attendeeCount === 1 ? "" : "s"}.</p>` +
      button(appUrl(`/dashboard/${eventSlug}`), "View dashboard"),
  );
  return deliver(organizerEmail, subject, text, html);
}

export async function sendNewMessageEmail(
  recipientEmail: string,
  recipientName: string | null,
  senderName: string,
  preview: string,
) {
  const hi = recipientName ? ` ${escHtml(recipientName)}` : "";
  const subject = `New message from ${senderName} on ${APP_NAME}`;
  const text = `Hi${recipientName ? ` ${recipientName}` : ""},\n\n${senderName} sent you a message:\n\n"${preview}"`;
  const html = layout(
    "New message",
    `<p style="font-size:15px;line-height:1.6">Hi${hi}, <strong>${escHtml(senderName)}</strong> sent you a message:</p>` +
      `<div style="background:#f7f3ec;border-radius:12px;padding:16px 20px;margin:12px 0;font-size:14px;line-height:1.5;color:#3c2814">${escHtml(preview)}</div>` +
      button(appUrl("/messages"), "Open messages"),
  );
  return deliver(recipientEmail, subject, text, html);
}

export async function sendEventReminderEmail(
  attendeeEmail: string,
  attendeeName: string | null,
  eventTitle: string,
  eventSlug: string,
  startsAt: Date,
) {
  const hi = attendeeName ? ` ${escHtml(attendeeName)}` : "";
  const when = startsAt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + " at " + startsAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const subject = `Reminder: ${eventTitle} is tomorrow`;
  const text = `Hi${attendeeName ? ` ${attendeeName}` : ""},\n\nJust a reminder — ${eventTitle} is happening ${when}. See you there!`;
  const html = layout(
    "Event tomorrow",
    `<p style="font-size:15px;line-height:1.6">Hi${hi}, just a reminder — <strong>${escHtml(eventTitle)}</strong> is happening <strong>${escHtml(when)}</strong>.</p>` +
      `<p style="font-size:15px;line-height:1.6;color:#6b625a">Make sure your profile is up to date so other attendees can find you.</p>` +
      button(appUrl(`/e/${eventSlug}`), "View event"),
  );
  return deliver(attendeeEmail, subject, text, html);
}

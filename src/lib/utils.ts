import { format, formatDistanceToNowStrict, isSameDay, isPast, isFuture, isWithinInterval } from "date-fns";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function parseList(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function firstName(name: string) {
  return name.split(/\s+/)[0] ?? name;
}

export function formatEventDate(start: Date, end: Date) {
  if (isSameDay(start, end)) {
    return `${format(start, "EEE, MMM d")} · ${format(start, "h:mm a")} – ${format(end, "h:mm a")}`;
  }
  return `${format(start, "MMM d, h:mm a")} – ${format(end, "MMM d, h:mm a")}`;
}

export function formatShortDate(d: Date) {
  return format(d, "EEE, MMM d");
}
export function formatTime(d: Date) {
  return format(d, "h:mm a");
}
export function formatDay(d: Date) {
  return { day: format(d, "d"), month: format(d, "MMM"), weekday: format(d, "EEE") };
}
export function relativeTime(d: Date) {
  return formatDistanceToNowStrict(d, { addSuffix: true });
}

export type EventPhase = "upcoming" | "live" | "past";
export function eventPhase(start: Date, end: Date): EventPhase {
  const now = new Date();
  if (isWithinInterval(now, { start, end })) return "live";
  if (isFuture(start)) return "upcoming";
  if (isPast(end)) return "past";
  return "upcoming";
}

export function appUrl(path = "") {
  const base = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000";
  return `${base}${path}`;
}

export function buildICS(e: { title: string; description: string; venue: string; address?: string | null; startsAt: Date; endsAt: Date; url: string }) {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\;");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//iConnect Events//EN",
    "BEGIN:VEVENT",
    `UID:${Math.random().toString(36).slice(2)}@iconnect`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(e.startsAt)}`,
    `DTEND:${fmt(e.endsAt)}`,
    `SUMMARY:${esc(e.title)}`,
    `DESCRIPTION:${esc(e.description.slice(0, 500))}\\n\\n${esc(e.url)}`,
    `LOCATION:${esc([e.venue, e.address].filter(Boolean).join(", "))}`,
    `URL:${e.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function googleCalendarUrl(e: { title: string; description: string; venue: string; startsAt: Date; endsAt: Date }) {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${fmt(e.startsAt)}/${fmt(e.endsAt)}`,
    details: e.description.slice(0, 800),
    location: e.venue,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export function pluralize(n: number, one: string, many = one + "s") {
  return `${n} ${n === 1 ? one : many}`;
}

export function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}

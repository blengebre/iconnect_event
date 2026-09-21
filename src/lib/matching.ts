/**
 * Deterministic, explainable people-matching.
 *
 * Score = weighted sum of
 *  - fit:        A's "looking for" satisfied by B's roles / status
 *  - mutual:     B's "looking for" satisfied by A (bonus when both directions match)
 *  - complement: HIRING <-> OPEN_TO_WORK, RAISING <-> INVESTING, plus event goals
 *  - overlap:    shared interests, skills, industry
 *  - text:       TF-IDF cosine similarity over profile text (bio, headline, intent)
 *
 * Every component contributes a human-readable reason, so the UI can say
 * "why you two should talk" instead of a bare percentage.
 */
import { LOOKING_FOR, lookingForLabel, statusLabel } from "./constants";
import { firstName, parseList } from "./utils";

export type MatchProfile = {
  id: string;
  name: string;
  headline?: string | null;
  title?: string | null;
  company?: string | null;
  bio?: string | null;
  industry?: string | null;
  city?: string | null;
  status: string;
  interests: string[];
  skills: string[];
  roles: string[];
  lookingFor: string[];
  goals: string[];
  intent?: string | null;
};

export type MatchResult = {
  userId: string;
  score: number; // 0..100
  label: "Great match" | "Strong match" | "Good match" | "Worth meeting";
  reasons: string[];
  icebreaker: string;
};

export function toMatchProfile(u: {
  id: string; name: string; headline?: string | null; title?: string | null; company?: string | null;
  bio?: string | null; industry?: string | null; city?: string | null; status: string;
  interests: string; skills: string; roles: string; lookingFor: string;
}, attendance?: { goals?: string; intent?: string | null } | null): MatchProfile {
  return {
    id: u.id,
    name: u.name,
    headline: u.headline,
    title: u.title,
    company: u.company,
    bio: u.bio,
    industry: u.industry,
    city: u.city,
    status: u.status,
    interests: parseList(u.interests),
    skills: parseList(u.skills),
    roles: parseList(u.roles),
    lookingFor: parseList(u.lookingFor),
    goals: parseList(attendance?.goals ?? "[]"),
    intent: attendance?.intent ?? null,
  };
}

const STOP = new Set("a an the and or of to in for on with at by from as is are be i my we our you your it its this that these those about into over under after before than then so very just also can will would could should have has had do does did not no yes more most less who what when where why how all any some such only own same too s t".split(" "));

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9+#\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter((t) => t.length > 2 && !STOP.has(t));
}

function profileText(p: MatchProfile) {
  return [p.headline, p.title, p.company, p.bio, p.industry, p.intent, ...p.interests, ...p.skills, ...p.roles].filter(Boolean).join(" ");
}

class TfIdf {
  private df = new Map<string, number>();
  private docs = new Map<string, Map<string, number>>();
  private n = 0;
  constructor(profiles: MatchProfile[]) {
    for (const p of profiles) {
      const tf = new Map<string, number>();
      for (const t of tokenize(profileText(p))) tf.set(t, (tf.get(t) ?? 0) + 1);
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
      this.docs.set(p.id, tf);
      this.n++;
    }
  }
  private vec(id: string) {
    const tf = this.docs.get(id);
    const v = new Map<string, number>();
    if (!tf) return v;
    for (const [t, c] of tf) {
      const idf = Math.log((this.n + 1) / ((this.df.get(t) ?? 0) + 1)) + 1;
      v.set(t, (1 + Math.log(c)) * idf);
    }
    return v;
  }
  cosine(a: string, b: string) {
    const va = this.vec(a), vb = this.vec(b);
    let dot = 0, na = 0, nb = 0;
    for (const [t, w] of va) { na += w * w; const wb = vb.get(t); if (wb) dot += w * wb; }
    for (const w of vb.values()) nb += w * w;
    if (!na || !nb) return 0;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }
  sharedTerms(a: string, b: string, limit = 3) {
    const va = this.vec(a), vb = this.vec(b);
    const shared: Array<[string, number]> = [];
    for (const [t, w] of va) { const wb = vb.get(t); if (wb) shared.push([t, w * wb]); }
    return shared.sort((x, y) => y[1] - x[1]).slice(0, limit).map((x) => x[0]);
  }
}

function satisfies(lookingForId: string, other: MatchProfile) {
  const def = LOOKING_FOR.find((l) => l.id === lookingForId);
  if (!def) return false;
  const roleHit = def.matches.some((r) => other.roles.includes(r));
  const statusHit = "status" in def && (def.status as readonly string[]).includes(other.status);
  return roleHit || statusHit;
}

const COMPLEMENTS: Record<string, string> = { HIRING: "OPEN_TO_WORK", OPEN_TO_WORK: "HIRING", RAISING: "INVESTING", INVESTING: "RAISING" };
const GOAL_COMPLEMENTS: Record<string, string[]> = {
  find_job: ["hire"], hire: ["find_job"], raise: ["invest"], invest: ["raise"], partners: ["partners"], friends: ["friends"],
};

function overlap<T>(a: T[], b: T[]) { return a.filter((x) => b.includes(x)); }

function joinNatural(items: string[]) {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function scorePair(me: MatchProfile, other: MatchProfile, tfidf: TfIdf): MatchResult {
  const reasons: Array<{ w: number; text: string }> = [];
  let score = 0;
  const o = firstName(other.name);

  // 1. Fit: what I'm looking for, they are
  const fits = me.lookingFor.filter((lf) => satisfies(lf, other));
  if (fits.length) {
    score += Math.min(0.45, 0.25 * fits.length);
    const what = joinNatural(fits.map((f) => lookingForLabel(f).toLowerCase()));
    const because = other.status !== "NETWORKING" ? `${o} is ${statusLabel(other.status).toLowerCase()}` : `${o} is a ${other.roles.slice(0, 2).join(" & ").toLowerCase() || "good fit"}`;
    reasons.push({ w: 3 + fits.length, text: `You're looking for ${what} — ${because}.` });
  }

  // 2. Mutual: what they're looking for, I am
  const mutual = other.lookingFor.filter((lf) => satisfies(lf, me));
  if (mutual.length) {
    score += Math.min(0.3, 0.18 * mutual.length);
    reasons.push({ w: 2.5 + mutual.length, text: `${o} is looking for ${joinNatural(mutual.map((f) => lookingForLabel(f).toLowerCase()))} — that's you.` });
  }
  if (fits.length && mutual.length) {
    score += 0.15;
    reasons.push({ w: 5, text: "Mutual fit — you're each what the other is looking for." });
  }

  // 3. Status complement
  if (COMPLEMENTS[me.status] === other.status) {
    score += 0.3;
    const text = me.status === "HIRING" ? `${o} is open to work and you're hiring.`
      : me.status === "OPEN_TO_WORK" ? `${o} is hiring and you're open to work.`
      : me.status === "RAISING" ? `${o} is investing and you're raising.`
      : `${o} is raising and you're investing.`;
    reasons.push({ w: 4, text });
  }

  // 4. Event goals complement
  const goalHits = me.goals.filter((g) => (GOAL_COMPLEMENTS[g] ?? []).some((c) => other.goals.includes(c)));
  if (goalHits.length) {
    score += 0.12;
    reasons.push({ w: 2, text: `Your goals for this event line up.` });
  }
  if (me.goals.includes("meet_founders") && other.roles.includes("Founder")) {
    score += 0.1;
    reasons.push({ w: 2, text: `You want to meet founders — ${o} founded ${other.company ?? "a company"}.` });
  }
  if (me.goals.includes("learn") && (other.roles.includes("Educator") || other.roles.includes("Researcher"))) {
    score += 0.08;
    reasons.push({ w: 1.5, text: `${o} loves teaching what they know.` });
  }

  // 5. Overlap
  const sharedInterests = overlap(me.interests, other.interests);
  if (sharedInterests.length) {
    score += Math.min(0.24, 0.08 * sharedInterests.length);
    reasons.push({ w: 1 + sharedInterests.length * 0.6, text: `You both care about ${joinNatural(sharedInterests.slice(0, 3))}.` });
  }
  const sharedSkills = overlap(me.skills, other.skills);
  if (sharedSkills.length) {
    score += Math.min(0.1, 0.04 * sharedSkills.length);
    reasons.push({ w: 1, text: `Shared craft: ${joinNatural(sharedSkills.slice(0, 2))}.` });
  }
  if (me.industry && me.industry === other.industry) {
    score += 0.06;
    reasons.push({ w: 0.8, text: `Same industry: ${me.industry}.` });
  }
  if (me.city && other.city && me.city !== other.city) {
    reasons.push({ w: 0.3, text: `${o} is visiting from ${other.city}.` });
  }

  // 6. Text similarity
  const sim = tfidf.cosine(me.id, other.id);
  if (sim > 0.08) {
    score += Math.min(0.2, sim * 0.6);
    const terms = tfidf.sharedTerms(me.id, other.id, 2).filter((t) => !sharedInterests.map((s) => s.toLowerCase()).includes(t));
    if (terms.length && reasons.length < 3) reasons.push({ w: 0.7, text: `Your profiles overlap on ${joinNatural(terms)}.` });
  }

  const pct = Math.round(Math.min(1, score / 1.35) * 100);
  const label: MatchResult["label"] = pct >= 75 ? "Great match" : pct >= 55 ? "Strong match" : pct >= 35 ? "Good match" : "Worth meeting";
  const topReasons = reasons.sort((a, b) => b.w - a.w).slice(0, 3).map((r) => r.text);
  if (!topReasons.length) topReasons.push(other.headline ? `${o} — ${other.headline}.` : `Say hello to ${o}.`);

  return { userId: other.id, score: pct, label, reasons: topReasons, icebreaker: icebreakerFor(me, other, { fits, mutual, sharedInterests }) };
}

function icebreakerFor(me: MatchProfile, other: MatchProfile, ctx: { fits: string[]; mutual: string[]; sharedInterests: string[] }) {
  const o = firstName(other.name);
  if (COMPLEMENTS[me.status] === other.status) {
    if (me.status === "HIRING") return `Hi ${o}! I'm building the team at ${me.company ?? "my company"} and saw you're open to new roles. What are you looking for next?`;
    if (me.status === "OPEN_TO_WORK") return `Hi ${o}! I noticed ${other.company ?? "you're"} hiring. I'd love to hear what the team is working on.`;
    if (me.status === "RAISING") return `Hi ${o}! I'm raising for ${me.company ?? "my startup"} — would love five minutes to tell you what we're building.`;
    return `Hi ${o}! I invest in early-stage companies and would love to hear about ${other.company ?? "what you're building"}.`;
  }
  if (ctx.sharedInterests.length) return `Hi ${o}! I see we're both into ${ctx.sharedInterests[0].toLowerCase()}. What brought you here today?`;
  if (ctx.fits.length) return `Hi ${o}! I'm looking to meet ${lookingForLabel(ctx.fits[0]).toLowerCase()} and your profile caught my eye. Up for a quick chat by the coffee?`;
  if (other.company) return `Hi ${o}! Curious about your work at ${other.company}. Got a few minutes today?`;
  return `Hi ${o}! Would love to say hello in person — where are you sitting?`;
}

/** Ranks everyone else for `me`. Deterministic: same inputs, same output. */
export function rankMatches(me: MatchProfile, others: MatchProfile[]): MatchResult[] {
  const tfidf = new TfIdf([me, ...others]);
  return others
    .filter((o) => o.id !== me.id)
    .map((o) => scorePair(me, o, tfidf))
    .sort((a, b) => b.score - a.score || a.userId.localeCompare(b.userId));
}

/** For organizers: best introductions across the whole room (pairs scored both directions). */
export function bestIntroductions(profiles: MatchProfile[], limit = 12) {
  const tfidf = new TfIdf(profiles);
  const pairs: Array<{ a: MatchProfile; b: MatchProfile; score: number; reasons: string[] }> = [];
  for (let i = 0; i < profiles.length; i++) {
    for (let j = i + 1; j < profiles.length; j++) {
      const ab = scorePair(profiles[i], profiles[j], tfidf);
      const ba = scorePair(profiles[j], profiles[i], tfidf);
      const score = Math.round((ab.score + ba.score) / 2);
      if (score < 30) continue;
      pairs.push({ a: profiles[i], b: profiles[j], score, reasons: [...new Set([...ab.reasons, ...ba.reasons])].slice(0, 2) });
    }
  }
  return pairs.sort((x, y) => y.score - x.score).slice(0, limit);
}

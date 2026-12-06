/**
 * Room challenges: small goals guests complete at an event that has circles on.
 * Each one is checked from what guests already do in the app (no honour system),
 * so nobody has to tick anything off. Pure: safe to import from client components.
 */

export type ChallengeId = "checkin" | "hello" | "circle_all" | "outside" | "exchange" | "helper" | "kudos";

export type Challenge = { id: ChallengeId; label: string; hint: string; points: number };

export const CHALLENGES: Challenge[] = [
  { id: "checkin", label: "Check in", hint: "Scan in at the door, or show your pass.", points: 5 },
  { id: "hello", label: "Say hello to your circle", hint: "Post in your circle chat.", points: 10 },
  { id: "circle_all", label: "Meet everyone in your circle", hint: "Tap “I met” with each circle-mate.", points: 30 },
  { id: "outside", label: "Meet someone outside your circle", hint: "Anyone you haven't shared a circle with.", points: 15 },
  { id: "exchange", label: "Meet someone who has what you need", hint: "They offer something you're seeking.", points: 20 },
  { id: "helper", label: "Offer help on a question", hint: "Tap “I can help” on the questions board.", points: 15 },
  { id: "kudos", label: "Give kudos", hint: "Thank someone you met.", points: 10 },
];

/** Points for every confirmed meeting at the event, on top of challenges. */
export const POINTS_PER_MEETING = 10;
/** Added to a circle's score when everyone in it has met everyone else. */
export const FULL_CIRCLE_BONUS = 25;

export function activeChallenges(off: string | null | undefined): Challenge[] {
  let skip: string[] = [];
  try { const v = JSON.parse(off ?? "[]"); if (Array.isArray(v)) skip = v.filter((x) => typeof x === "string"); } catch { /* bad value: all on */ }
  return CHALLENGES.filter((c) => !skip.includes(c.id));
}

export function isChallengeId(id: string): id is ChallengeId {
  return CHALLENGES.some((c) => c.id === id);
}

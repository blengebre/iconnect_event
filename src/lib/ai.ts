import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { MatchProfile } from "./matching";

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic();
  return client;
}

function describe(p: MatchProfile) {
  return [
    `Name: ${p.name}`,
    p.headline && `Headline: ${p.headline}`,
    p.title && p.company && `Role: ${p.title} at ${p.company}`,
    p.bio && `Bio: ${p.bio}`,
    `Status: ${p.status}`,
    p.roles.length && `Roles: ${p.roles.join(", ")}`,
    p.interests.length && `Interests: ${p.interests.join(", ")}`,
    p.lookingFor.length && `Looking for: ${p.lookingFor.join(", ")}`,
    p.intent && `Why they're at this event: ${p.intent}`,
  ].filter(Boolean).join("\n");
}

/**
 * Optional LLM polish on top of the deterministic matcher: a warm, specific
 * opening line. Returns null when the API key is missing or anything fails,
 * so callers always fall back to the deterministic icebreaker.
 */
export async function aiIcebreaker(me: MatchProfile, other: MatchProfile, eventTitle: string): Promise<string | null> {
  if (!aiEnabled()) return null;
  try {
    const res = await getClient().messages.create({
      model: "claude-opus-5",
      max_tokens: 300,
      output_config: { effort: "low" },
      system: "You write short, warm, specific opening messages that one attendee at a networking event could send to another. One or two sentences, first person, no emojis, no hashtags, never generic. Mention one concrete thing from the other person's profile. Reply with the message only.",
      messages: [{
        role: "user",
        content: `Event: ${eventTitle}\n\nI am:\n${describe(me)}\n\nThey are:\n${describe(other)}\n\nWrite the opening message I should send.`,
      }],
    });
    if (res.stop_reason === "refusal") return null;
    const text = res.content.find((b) => b.type === "text")?.text?.trim();
    return text || null;
  } catch (err) {
    console.warn("aiIcebreaker failed", err);
    return null;
  }
}

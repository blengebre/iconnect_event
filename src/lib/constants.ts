export const APP_NAME = "iConnect Events";
export const APP_TAGLINE = "Every guest, connected.";

export const CATEGORIES = [
  { id: "tech", label: "Tech & Startups" },
  { id: "business", label: "Business & Finance" },
  { id: "design", label: "Design & Creative" },
  { id: "social", label: "Social & Community" },
  { id: "culture", label: "Culture & Food" },
  { id: "education", label: "Education & Workshops" },
  { id: "health", label: "Health & Wellness" },
  { id: "outdoors", label: "Outdoors & Sports" },
  { id: "arts", label: "Arts & Music" },
  { id: "impact", label: "Impact & NGO" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function categoryLabel(id: string) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export const STATUSES = [
  { id: "NETWORKING", label: "Just networking", short: "Networking", hint: "Here to meet people and learn." },
  { id: "HIRING", label: "Hiring", short: "Hiring", hint: "I'm looking for people to join my team." },
  { id: "OPEN_TO_WORK", label: "Open to work", short: "Open to work", hint: "I'm looking for my next role." },
  { id: "RAISING", label: "Raising funds", short: "Raising", hint: "I'm fundraising for my company." },
  { id: "INVESTING", label: "Investing", short: "Investing", hint: "I'm looking for companies to back." },
] as const;

export type StatusId = (typeof STATUSES)[number]["id"];

export function statusLabel(id: string) {
  return STATUSES.find((s) => s.id === id)?.short ?? "Networking";
}

export const ROLES = [
  "Founder", "Engineer", "Designer", "Product", "Investor", "Marketer", "Sales",
  "Operations", "Researcher", "Student", "Data", "Finance", "Legal", "HR & Talent",
  "Educator", "Creator", "Policy", "Healthcare", "Agriculture", "Logistics",
];

const ROLE_PLURALS: Record<string, string> = {
  Founder: "founders", Engineer: "engineers", Designer: "designers", Product: "product people", Investor: "investors", Marketer: "marketers",
  Sales: "in sales", Operations: "operators", Researcher: "researchers", Student: "students", Data: "data people", Finance: "in finance",
  Legal: "lawyers", "HR & Talent": "in talent", Educator: "educators", Creator: "creators", Policy: "in policy", Healthcare: "in healthcare",
  Agriculture: "in agriculture", Logistics: "in logistics",
};
export function rolePlural(role: string, n: number) {
  if (n === 1) return ROLE_PLURALS[role]?.startsWith("in ") ? ROLE_PLURALS[role] : role.toLowerCase();
  return ROLE_PLURALS[role] ?? role.toLowerCase();
}

export const LOOKING_FOR = [
  { id: "cofounder", label: "A co-founder", matches: ["Founder", "Engineer", "Product", "Designer"] },
  { id: "investors", label: "Investors", matches: ["Investor", "Finance"], status: ["INVESTING"] },
  { id: "startups", label: "Startups to back", matches: ["Founder"], status: ["RAISING"] },
  { id: "engineers", label: "Engineers", matches: ["Engineer", "Data"] },
  { id: "designers", label: "Designers", matches: ["Designer", "Creator"] },
  { id: "mentors", label: "Mentors", matches: ["Founder", "Investor", "Educator", "Operations"] },
  { id: "talent", label: "People to hire", matches: [], status: ["OPEN_TO_WORK"] },
  { id: "jobs", label: "Job opportunities", matches: ["HR & Talent", "Founder"], status: ["HIRING"] },
  { id: "customers", label: "Customers & partners", matches: ["Operations", "Sales", "Founder", "Product"] },
  { id: "collaborators", label: "Collaborators", matches: ["Creator", "Designer", "Engineer", "Researcher"] },
  { id: "friends", label: "New friends", matches: [] },
  { id: "learning", label: "People to learn from", matches: ["Educator", "Researcher", "Founder", "Engineer"] },
] as const;

export type LookingForId = (typeof LOOKING_FOR)[number]["id"];

export function lookingForLabel(id: string) {
  return LOOKING_FOR.find((l) => l.id === id)?.label ?? id;
}

export const INTERESTS = [
  "AI & ML", "Fintech", "Agritech", "Healthtech", "Edtech", "E-commerce", "Mobile", "Web3",
  "Climate", "Coffee", "Food", "Music", "Film", "Photography", "Fashion", "Travel", "Running",
  "Football", "Basketball", "Hiking", "Books", "Podcasts", "Design systems", "UX research",
  "Open source", "Cloud", "Cybersecurity", "Data science", "Product management", "Growth",
  "Branding", "Public policy", "Tourism", "Real estate", "Logistics", "Manufacturing",
  "Renewable energy", "Diaspora", "Startups", "Venture capital", "Community building",
];

export const INDUSTRIES = [
  "Technology", "Finance & Banking", "Agriculture", "Healthcare", "Education", "Media & Creative",
  "Hospitality & Tourism", "Retail & E-commerce", "Manufacturing", "Logistics", "Energy",
  "NGO & Development", "Government", "Real estate", "Telecom", "Consulting",
];

export const CITIES = ["Addis Ababa", "Hawassa", "Bahir Dar", "Dire Dawa", "Mekelle", "Adama", "Gondar", "Jimma", "Lalibela"];

export const EVENT_GOALS = [
  { id: "meet_founders", label: "Meet founders" },
  { id: "find_job", label: "Find a job" },
  { id: "hire", label: "Hire talent" },
  { id: "raise", label: "Talk to investors" },
  { id: "invest", label: "Find startups" },
  { id: "learn", label: "Learn something new" },
  { id: "partners", label: "Find partners or customers" },
  { id: "friends", label: "Make friends" },
];

export const MEETUP_SPOTS = ["Coffee corner", "Registration desk", "Main stage entrance", "Lounge area", "Outside terrace", "Sponsor booths", "Food area"];

/* eslint-disable @typescript-eslint/no-explicit-any */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { pairScorer, rankMutual, toMatchProfile } from "../src/lib/matching";
import { circleName, formGroups } from "../src/lib/circle-groups";

const db = new PrismaClient();
const PASSWORD = "iconnect2026";

// Deterministic PRNG so the demo is the same every run
let seed = 20260920;
const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = <T,>(arr: T[], n: number) => { const a = [...arr]; const out: T[] = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(rand() * a.length), 1)[0]); return out; };
const daysAgo = (n: number, h: number, m = 0) => { const d = new Date(now); d.setDate(d.getDate() - n); d.setHours(h, m, 0, 0); return d; };
const daysOut = (n: number, h: number, m = 0) => { const d = new Date(now); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d; };
const J = (a: string[]) => JSON.stringify(a);
const av = (k: string) => `/images/avatars/${k}.jpg`;
const cv = (k: string) => `/images/covers/${k}.jpg`;

type P = { key: string; name: string; email: string; headline: string; title: string; company: string; city: string; industry: string; bio: string; status: string; roles: string[]; skills: string[]; interests: string[]; lookingFor: string[]; linkedin?: string; website?: string };

const people: P[] = [
  { key: "dawit", name: "Dawit Alemu", email: "demo@iconnect.events", headline: "Building iConnect · community organizer in Addis", title: "Founder", company: "iConnect", city: "Addis Ababa", industry: "Technology", bio: "I've run tech meetups in Addis since 2019. Started iConnect because I kept watching people leave events without meeting the one person they came for. Always happy to talk community, product, and where to get the best macchiato in Bole.", status: "HIRING", roles: ["Founder", "Product"], skills: ["Community building", "Product strategy", "Event ops"], interests: ["Startups", "Community building", "Coffee", "Product management", "Podcasts"], lookingFor: ["engineers", "designers", "customers"], linkedin: "https://linkedin.com/in/dawitalemu" },
  { key: "hanna", name: "Hanna Tesfaye", email: "hanna@example.com", headline: "Founder, Gebeya Logistics — last-mile delivery for Ethiopian SMEs", title: "CEO & Co-founder", company: "Gebeya Logistics", city: "Addis Ababa", industry: "Logistics", bio: "We move 4,000 parcels a day across Addis with a network of motorbike riders. Raised a pre-seed last year, now scaling to Adama and Hawassa. Looking for a senior backend engineer and always keen to compare notes with other ops-heavy founders.", status: "HIRING", roles: ["Founder", "Operations"], skills: ["Operations", "Fundraising", "Logistics", "Team building"], interests: ["Logistics", "E-commerce", "Startups", "Coffee", "Running"], lookingFor: ["engineers", "investors", "customers"], linkedin: "https://linkedin.com/in/hannatesfaye" },
  { key: "meron", name: "Meron Tadesse", email: "meron@example.com", headline: "Angel investor · ex-Safaricom Ethiopia · fintech & agritech", title: "Partner", company: "Nile Angels", city: "Addis Ababa", industry: "Finance & Banking", bio: "I spent eight years in telecom and mobile money before moving to the investing side. I back pre-seed teams in Ethiopia and Kenya, cheques of $25–100k, and I like founders who know their unit economics cold.", status: "INVESTING", roles: ["Investor", "Finance"], skills: ["Due diligence", "Mobile money", "Go-to-market"], interests: ["Fintech", "Agritech", "Venture capital", "Startups", "Books"], lookingFor: ["startups", "cofounder"], linkedin: "https://linkedin.com/in/merontadesse" },
  { key: "kaleb", name: "Kaleb Girma", email: "kaleb@example.com", headline: "Senior backend engineer · Go, Postgres, distributed systems", title: "Senior Software Engineer", company: "Previously at Chapa", city: "Addis Ababa", industry: "Technology", bio: "Seven years building payment infrastructure. Led the settlement service at a payments company handling millions of transactions a month. Left in August and taking my time to find a team where I can own a system end-to-end.", status: "OPEN_TO_WORK", roles: ["Engineer"], skills: ["Go", "PostgreSQL", "Kubernetes", "System design"], interests: ["Fintech", "Open source", "Cloud", "Football", "Cybersecurity"], lookingFor: ["jobs", "cofounder", "learning"], linkedin: "https://linkedin.com/in/kalebgirma" },
  { key: "selam", name: "Selamawit Bekele", email: "selamawit@example.com", headline: "Product designer · design systems for African fintechs", title: "Lead Product Designer", company: "Kifiya Financial Technology", city: "Addis Ababa", industry: "Technology", bio: "I design for people who bank on a $60 phone with patchy data. Currently leading design at Kifiya; before that, freelance for three fintechs. I mentor two junior designers and I'm looking for more.", status: "NETWORKING", roles: ["Designer", "Product"], skills: ["Figma", "Design systems", "UX research", "Amharic localization"], interests: ["Design systems", "UX research", "Fintech", "Photography", "Film"], lookingFor: ["collaborators", "learning", "friends"], linkedin: "https://linkedin.com/in/selamawitbekele" },
  { key: "yonas", name: "Yonas Haile", email: "yonas@example.com", headline: "Co-founder, Ashewa — agri marketplace for smallholder farmers", title: "Co-founder & CTO", company: "Ashewa", city: "Bahir Dar", industry: "Agriculture", bio: "We connect 12,000 farmers around Lake Tana to buyers in Addis with a USSD app and a cold-chain truck. Raising a seed round to expand to Gondar. I write the code and drive the truck when needed.", status: "RAISING", roles: ["Founder", "Engineer"], skills: ["Python", "Django", "USSD", "Supply chain"], interests: ["Agritech", "Climate", "Startups", "Hiking", "Renewable energy"], lookingFor: ["investors", "mentors", "engineers"], linkedin: "https://linkedin.com/in/yonashaile" },
  { key: "liya", name: "Liya Mekonnen", email: "liya@example.com", headline: "Growth marketer · 0→1 for consumer apps in East Africa", title: "Head of Growth", company: "Ride", city: "Addis Ababa", industry: "Technology", bio: "I've run growth at two consumer apps in Addis, from launch to a million users. Obsessed with referral loops and Telegram distribution. Open to advising early-stage teams.", status: "NETWORKING", roles: ["Marketer", "Product"], skills: ["Growth", "Analytics", "Telegram marketing", "Copywriting"], interests: ["Growth", "Mobile", "Podcasts", "Music", "Startups"], lookingFor: ["collaborators", "startups", "friends"], linkedin: "https://linkedin.com/in/liyamekonnen" },
  { key: "bereket", name: "Bereket Assefa", email: "bereket@example.com", headline: "iOS engineer · 3 apps on the App Store · open to relocate", title: "Mobile Engineer", company: "Freelance", city: "Adama", industry: "Technology", bio: "Swift and Kotlin. Shipped a Ethiopian calendar app with 200k downloads. I'm looking for a full-time mobile role at a product company in Addis, or a technical co-founder seat.", status: "OPEN_TO_WORK", roles: ["Engineer"], skills: ["Swift", "Kotlin", "React Native", "App Store optimization"], interests: ["Mobile", "Football", "Music", "Open source", "Startups"], lookingFor: ["jobs", "cofounder"], linkedin: "https://linkedin.com/in/bereketassefa" },
  { key: "nahom", name: "Nahom Tesfaye", email: "nahom@example.com", headline: "Filmmaker & creative director · Addis stories for global screens", title: "Creative Director", company: "Kana Studios", city: "Addis Ababa", industry: "Media & Creative", bio: "Directed two documentaries about Addis nightlife and the coffee trade. I run a small studio doing brand films for startups and NGOs. Looking for collaborators and clients who want something better than stock footage.", status: "NETWORKING", roles: ["Creator", "Founder"], skills: ["Directing", "Editing", "Brand storytelling"], interests: ["Film", "Music", "Photography", "Coffee", "Branding"], lookingFor: ["customers", "collaborators"], website: "https://kanastudios.et" },
  { key: "ruth", name: "Ruth Abebe", email: "ruth@example.com", headline: "Data scientist · credit scoring for the unbanked", title: "Senior Data Scientist", company: "Kifiya Financial Technology", city: "Addis Ababa", industry: "Finance & Banking", bio: "I build credit models from mobile money and airtime data. PhD dropout, no regrets. I'd love to meet founders who need a data lead and researchers working on responsible AI in Africa.", status: "NETWORKING", roles: ["Data", "Researcher"], skills: ["Python", "Machine learning", "Credit risk", "SQL"], interests: ["AI & ML", "Data science", "Fintech", "Books", "Hiking"], lookingFor: ["cofounder", "learning", "collaborators"], linkedin: "https://linkedin.com/in/ruthabebe" },
  { key: "samuel", name: "Samuel Worku", email: "samuel@example.com", headline: "VP Engineering, Chapa · hiring 6 engineers this quarter", title: "VP Engineering", company: "Chapa", city: "Addis Ababa", industry: "Finance & Banking", bio: "I run a 40-person engineering org at a payments company. We're hiring backend, mobile and SRE. I care about mentoring and I'm building the kind of engineering culture I wish I'd had at 25.", status: "HIRING", roles: ["Engineer", "Operations"], skills: ["Engineering management", "Node.js", "Cloud", "Hiring"], interests: ["Fintech", "Cloud", "Cybersecurity", "Basketball", "Podcasts"], lookingFor: ["talent", "engineers"], linkedin: "https://linkedin.com/in/samuelworku" },
  { key: "martha", name: "Martha Getachew", email: "martha@example.com", headline: "Founder, Tena Health — telemedicine for rural clinics", title: "Founder & CEO", company: "Tena Health", city: "Hawassa", industry: "Healthcare", bio: "Former physician, now building software so nurses in rural Sidama can consult specialists in Addis. Piloting in 14 clinics. Raising a seed round and looking for a CTO.", status: "RAISING", roles: ["Founder", "Healthcare"], skills: ["Clinical operations", "Fundraising", "Public health"], interests: ["Healthtech", "AI & ML", "Impact", "Running", "Books"], lookingFor: ["cofounder", "investors", "engineers"], linkedin: "https://linkedin.com/in/marthagetachew" },
  { key: "eyob", name: "Eyob Kebede", email: "eyob@example.com", headline: "Frontend engineer · React, TypeScript · loves design systems", title: "Frontend Engineer", company: "Gebeya", city: "Addis Ababa", industry: "Technology", bio: "I turn Figma files into pixel-perfect, accessible interfaces. Currently at Gebeya; I've also contributed to a couple of open source UI libraries. Would love to work more closely with designers.", status: "NETWORKING", roles: ["Engineer"], skills: ["React", "TypeScript", "Tailwind", "Accessibility"], interests: ["Design systems", "Open source", "Web3", "Music", "Football"], lookingFor: ["designers", "collaborators", "learning"] },
  { key: "sara", name: "Sara Hailu", email: "sara@example.com", headline: "Tourism entrepreneur · boutique tours to Lalibela & Tigray", title: "Founder", company: "Habesha Journeys", city: "Lalibela", industry: "Hospitality & Tourism", bio: "I run curated small-group tours to the rock churches and the Simien mountains. Looking for a partner to build a booking platform and for photographers to collaborate with.", status: "NETWORKING", roles: ["Founder", "Operations"], skills: ["Tour operations", "Hospitality", "Partnerships"], interests: ["Tourism", "Travel", "Photography", "Hiking", "Coffee"], lookingFor: ["engineers", "collaborators", "customers"], website: "https://habeshajourneys.com" },
  { key: "bethel", name: "Bethel Yohannes", email: "bethel@example.com", headline: "Software engineering student at AAU · hackathon addict", title: "Student", company: "Addis Ababa University", city: "Addis Ababa", industry: "Education", bio: "Final-year CS student. Won the Ethiopian Space Science hackathon last year with a satellite imagery project. Looking for an internship where I can learn from real engineers.", status: "OPEN_TO_WORK", roles: ["Student", "Engineer"], skills: ["Python", "JavaScript", "Computer vision"], interests: ["AI & ML", "Open source", "Startups", "Basketball", "Climate"], lookingFor: ["jobs", "mentors", "learning"] },
  { key: "henok", name: "Henok Mulugeta", email: "henok@example.com", headline: "Fintech product lead · mobile money & merchant payments", title: "Product Lead", company: "Telebirr", city: "Addis Ababa", industry: "Finance & Banking", bio: "I lead merchant payments product at Ethiopia's largest mobile money platform. Interested in interoperability, QR payments and what small merchants actually need.", status: "NETWORKING", roles: ["Product", "Finance"], skills: ["Product management", "Payments", "Stakeholder management"], interests: ["Fintech", "Product management", "E-commerce", "Books", "Football"], lookingFor: ["startups", "collaborators", "learning"], linkedin: "https://linkedin.com/in/henokmulugeta" },
  { key: "tsion", name: "Tsion Fikre", email: "tsion@example.com", headline: "Brand designer · identities for Ethiopian startups and cafés", title: "Brand Designer", company: "Studio Tsion", city: "Addis Ababa", industry: "Media & Creative", bio: "I've designed 30+ brand identities, from coffee roasters to fintechs. Looking for founders who care about craft and for a developer partner to offer web design too.", status: "NETWORKING", roles: ["Designer", "Creator"], skills: ["Branding", "Illustration", "Typography"], interests: ["Branding", "Coffee", "Fashion", "Photography", "Design systems"], lookingFor: ["customers", "engineers", "collaborators"], website: "https://studiotsion.com" },
  { key: "girma", name: "Girma Wolde", email: "girma@example.com", headline: "Coffee exporter · 3rd generation · specialty lots from Yirgacheffe", title: "Managing Director", company: "Wolde Coffee Exports", city: "Addis Ababa", industry: "Agriculture", bio: "Our family has exported coffee since 1974. I'm modernizing traceability with QR codes on every bag and looking for tech partners and international buyers.", status: "NETWORKING", roles: ["Founder", "Sales", "Agriculture"], skills: ["Export", "Supply chain", "Negotiation"], interests: ["Coffee", "Agritech", "Logistics", "Travel", "Diaspora"], lookingFor: ["engineers", "customers", "collaborators"] },
  { key: "rahel", name: "Rahel Demissie", email: "rahel@example.com", headline: "HR & talent lead · placed 200+ engineers in Ethiopian startups", title: "Head of Talent", company: "Gebeya", city: "Addis Ababa", industry: "Technology", bio: "I match engineers with companies across Africa. If you're hiring or looking, talk to me — I probably know the right person.", status: "HIRING", roles: ["HR & Talent", "Operations"], skills: ["Recruiting", "Employer branding", "Interviewing"], interests: ["Startups", "Community building", "Podcasts", "Books", "Running"], lookingFor: ["talent", "customers"], linkedin: "https://linkedin.com/in/raheldemissie" },
  { key: "abel", name: "Abel Tadesse", email: "abel@example.com", headline: "DevOps / SRE · AWS, Terraform, on-call survivor", title: "Site Reliability Engineer", company: "Ethio Telecom", city: "Addis Ababa", industry: "Telecom", bio: "I keep large systems up. Looking to move into a startup where infra decisions actually matter, ideally fintech.", status: "OPEN_TO_WORK", roles: ["Engineer"], skills: ["AWS", "Terraform", "Kubernetes", "Observability"], interests: ["Cloud", "Cybersecurity", "Open source", "Football", "Hiking"], lookingFor: ["jobs", "learning"] },
  { key: "anna", name: "Anna Lindqvist", email: "anna@example.com", headline: "Impact investor visiting from Stockholm · climate & agri", title: "Investment Manager", company: "Norrsken Africa", city: "Nairobi", industry: "Finance & Banking", bio: "In Addis for two weeks meeting founders in climate, agri and health. Cheques of $200k–1M. Looking for teams with traction outside the capital.", status: "INVESTING", roles: ["Investor"], skills: ["Impact measurement", "Portfolio support"], interests: ["Climate", "Agritech", "Healthtech", "Venture capital", "Hiking"], lookingFor: ["startups"], linkedin: "https://linkedin.com/in/annalindqvist" },
  { key: "tomas", name: "Tomas Berhane", email: "tomas@example.com", headline: "Diaspora founder · back from Washington DC to build in Addis", title: "Founder", company: "Kemer Pay", city: "Addis Ababa", industry: "Finance & Banking", bio: "Spent 12 years in DC fintech. Moved back last year to build cross-border remittances for the diaspora. Raising a seed round, hiring a first engineer.", status: "RAISING", roles: ["Founder", "Finance"], skills: ["Remittances", "Compliance", "Fundraising"], interests: ["Fintech", "Diaspora", "Startups", "Basketball", "Coffee"], lookingFor: ["investors", "engineers", "cofounder"], linkedin: "https://linkedin.com/in/tomasberhane" },
  { key: "elena", name: "Elena Rossi", email: "elena@example.com", headline: "UX researcher · fieldwork across 6 African markets", title: "UX Research Lead", company: "Freelance", city: "Addis Ababa", industry: "Technology", bio: "I run field studies for products in markets people design for from afar. Based in Addis for the year. Open to projects and to teaching research methods.", status: "NETWORKING", roles: ["Researcher", "Designer"], skills: ["User research", "Ethnography", "Workshop facilitation"], interests: ["UX research", "Design systems", "Travel", "Books", "Film"], lookingFor: ["customers", "collaborators", "friends"] },
  { key: "lucia", name: "Lucia Fernandes", email: "lucia@example.com", headline: "Program manager at an NGO · digital skills for youth", title: "Program Manager", company: "Digital Opportunity Trust", city: "Addis Ababa", industry: "NGO & Development", bio: "I run digital skills programs for 3,000 young people a year. Looking for tech companies to host interns and mentors to volunteer an hour a month.", status: "NETWORKING", roles: ["Operations", "Educator"], skills: ["Program management", "Partnerships", "Curriculum design"], interests: ["Community building", "Edtech", "Impact", "Music", "Travel"], lookingFor: ["mentors", "customers", "collaborators"] },
  { key: "michael", name: "Michael Assefa", email: "michael@example.com", headline: "Full-stack engineer · Next.js & Django · building side projects", title: "Software Engineer", company: "Kuraz Tech", city: "Addis Ababa", industry: "Technology", bio: "Day job at an edtech; nights on an Ethiopian recipe app with 8k users. Looking for a designer co-founder to make it beautiful.", status: "NETWORKING", roles: ["Engineer", "Founder"], skills: ["Next.js", "Django", "PostgreSQL"], interests: ["Food", "Open source", "Edtech", "Startups", "Football"], lookingFor: ["cofounder", "designers"] },
  { key: "jonas", name: "Jonas Weber", email: "jonas@example.com", headline: "Photographer · portraits & events · Addis based since 2021", title: "Photographer", company: "Freelance", city: "Addis Ababa", industry: "Media & Creative", bio: "I shoot events, founders and coffee farms. Available for editorial and brand work. Always happy to trade tips with other creatives.", status: "NETWORKING", roles: ["Creator"], skills: ["Photography", "Lightroom", "Event coverage"], interests: ["Photography", "Coffee", "Travel", "Hiking", "Film"], lookingFor: ["customers", "collaborators", "friends"], website: "https://jonasweber.photo" },
  { key: "omar", name: "Omar Yusuf", email: "omar@example.com", headline: "Logistics ops lead · Dire Dawa corridor · ex-DHL", title: "Operations Director", company: "Horn Freight", city: "Dire Dawa", industry: "Logistics", bio: "15 years in freight along the Djibouti corridor. Looking for software partners to digitize customs paperwork and for founders in logistics to compare notes.", status: "NETWORKING", roles: ["Operations", "Logistics"], skills: ["Freight", "Customs", "Fleet management"], interests: ["Logistics", "Manufacturing", "Real estate", "Football", "Travel"], lookingFor: ["engineers", "collaborators", "startups"] },
  { key: "daniel", name: "Daniel Tekle", email: "daniel@example.com", headline: "Professor of computer science, AAU · AI for Amharic", title: "Associate Professor", company: "Addis Ababa University", city: "Addis Ababa", industry: "Education", bio: "My lab works on Amharic and Tigrinya NLP. We've released open datasets and models. Looking for industry partners to deploy them and for students to join.", status: "HIRING", roles: ["Educator", "Researcher"], skills: ["NLP", "Machine learning", "Teaching"], interests: ["AI & ML", "Open source", "Edtech", "Books", "Podcasts"], lookingFor: ["talent", "collaborators", "startups"], linkedin: "https://linkedin.com/in/danieltekle" },
  { key: "kenji", name: "Kenji Nakamura", email: "kenji@example.com", headline: "JICA advisor · manufacturing & kaizen · Ethiopia office", title: "Senior Advisor", company: "JICA Ethiopia", city: "Addis Ababa", industry: "Manufacturing", bio: "I support Ethiopian factories adopting lean practices. Interested in how software and sensors can help small manufacturers.", status: "NETWORKING", roles: ["Operations", "Educator"], skills: ["Lean manufacturing", "Kaizen", "Training"], interests: ["Manufacturing", "Renewable energy", "Logistics", "Hiking", "Food"], lookingFor: ["startups", "collaborators"] },
  { key: "mei", name: "Mei Chen", email: "mei@example.com", headline: "Solar energy founder · pay-as-you-go for off-grid homes", title: "Co-founder", company: "Tsehay Solar", city: "Hawassa", industry: "Energy", bio: "We've installed 6,000 PAYG solar systems around Hawassa. Raising a Series A and hiring a CFO and a data analyst.", status: "RAISING", roles: ["Founder", "Operations"], skills: ["Solar", "PAYG finance", "Field operations"], interests: ["Renewable energy", "Climate", "Fintech", "Hiking", "Data science"], lookingFor: ["investors", "talent", "mentors"], linkedin: "https://linkedin.com/in/meichen" },
  { key: "matias", name: "Matias Alvarez", email: "matias@example.com", headline: "Backend engineer at a Berlin startup · remote from Addis", title: "Backend Engineer", company: "Remote (Berlin)", city: "Addis Ababa", industry: "Technology", bio: "Spending six months in Addis. I work remotely and would love to meet local engineers, contribute to open source, and find a football team.", status: "NETWORKING", roles: ["Engineer"], skills: ["Rust", "Python", "Event-driven systems"], interests: ["Open source", "Football", "Coffee", "Travel", "Cloud"], lookingFor: ["friends", "collaborators", "learning"] },
  { key: "sofia", name: "Sofia Alemayehu", email: "sofia@example.com", headline: "Lawyer · startup incorporation, ESOPs, cross-border deals", title: "Partner", company: "Alemayehu & Co", city: "Addis Ababa", industry: "Consulting", bio: "I help founders incorporate, set up option plans and close rounds with foreign investors. First consultation is free for anyone I meet at an event.", status: "NETWORKING", roles: ["Legal", "Founder"], skills: ["Corporate law", "Contracts", "Fundraising documents"], interests: ["Startups", "Venture capital", "Books", "Travel", "Public policy"], lookingFor: ["customers", "startups", "friends"], linkedin: "https://linkedin.com/in/sofiaalemayehu" },
];


// Seeking & offering per person: [category, detail]
type SO = Array<[string, string]>;
const SEEK_OFFER: Record<string, { seek: SO; offer: SO }> = {
  dawit: { seek: [["talent", "Two full-stack engineers for iConnect"], ["customers", "Organizers running 50+ person events"]], offer: [["intros", "Intros across the Addis tech scene"], ["advice", "Running community events that people come back to"]] },
  hanna: { seek: [["talent", "Senior backend engineer to own dispatch"], ["funding", "Seed round to expand to Adama & Hawassa"]], offer: [["jobs", "Backend + ops roles at Gebeya Logistics"], ["advice", "Scaling last-mile ops on a budget"]] },
  meron: { seek: [["funding", "Pre-seed fintech & agritech teams to back"]], offer: [["funding", "Angel cheques $25–100k"], ["mentorship", "Unit economics & go-to-market for mobile money"]] },
  kaleb: { seek: [["jobs", "Senior backend role, ideally payments"], ["cofounder", "A technical co-founder seat"]], offer: [["talent", "Go/Postgres system design, 7 yrs payments"], ["advice", "Settlement & reconciliation architecture"]] },
  selam: { seek: [["collab", "Engineers who care about design systems"]], offer: [["mentorship", "Mentoring junior product designers"], ["feedback", "UX reviews for low-end Android flows"]] },
  yonas: { seek: [["funding", "Seed round to expand to Gondar"], ["mentorship", "Someone who's scaled a marketplace"]], offer: [["customers", "Direct access to 12,000 farmers"], ["advice", "USSD products that actually get used"]] },
  liya: { seek: [["collab", "Creators for founder video stories"]], offer: [["advice", "Growth & Telegram distribution"], ["mentorship", "Advising early consumer teams"]] },
  bereket: { seek: [["jobs", "Full-time mobile role in Addis"], ["cofounder", "Technical co-founder seat"]], offer: [["talent", "Swift + Kotlin, 3 apps shipped"]] },
  nahom: { seek: [["customers", "Startups who want a brand film"]], offer: [["collab", "Film & storytelling for creative projects"]] },
  ruth: { seek: [["cofounder", "Founder who needs a data lead"]], offer: [["advice", "Credit scoring from mobile money data"], ["feedback", "Review your ML approach"]] },
  samuel: { seek: [["talent", "6 engineers: backend, mobile, SRE"]], offer: [["jobs", "Engineering roles at Chapa"], ["mentorship", "Mentoring engineers moving into lead roles"]] },
  martha: { seek: [["cofounder", "A CTO for Tena Health"], ["funding", "Seed round for 14→100 clinics"]], offer: [["customers", "Pilots in 14 rural clinics"]] },
  eyob: { seek: [["collab", "Designers to pair with"]], offer: [["talent", "React/TypeScript, accessibility"]] },
  sara: { seek: [["talent", "A developer to build our booking platform"], ["collab", "Photographers for heritage tours"]], offer: [["partners", "Tour partnerships in Lalibela & Simien"]] },
  bethel: { seek: [["jobs", "An engineering internship"], ["mentorship", "A senior engineer to learn from"]], offer: [["talent", "Python & computer vision, hackathon winner"]] },
  henok: { seek: [["partners", "Startups building on merchant payments"]], offer: [["intros", "Intros into Telebirr's merchant team"], ["advice", "QR payments & interoperability"]] },
  tsion: { seek: [["customers", "Founders who care about craft"], ["collab", "A developer partner for web projects"]], offer: [["collab", "Brand identity & illustration"]] },
  girma: { seek: [["talent", "Tech partner for coffee traceability"], ["customers", "International specialty buyers"]], offer: [["partners", "Direct-trade coffee supply"]] },
  rahel: { seek: [["customers", "Startups hiring engineers"]], offer: [["intros", "Intros to 200+ vetted engineers"], ["advice", "Salary benchmarks & hiring process"]] },
  abel: { seek: [["jobs", "SRE role at a fintech startup"]], offer: [["talent", "AWS, Terraform, Kubernetes"]] },
  anna: { seek: [["funding", "Climate, agri & health teams outside Addis"]], offer: [["funding", "Impact cheques $200k–1M"], ["intros", "Intros to Nordic co-investors"]] },
  tomas: { seek: [["funding", "Seed for diaspora remittances"], ["talent", "First engineer"]], offer: [["advice", "US fintech compliance"], ["intros", "DC diaspora investor network"]] },
  elena: { seek: [["customers", "Teams that need field research"]], offer: [["feedback", "User research & usability tests"]] },
  lucia: { seek: [["mentorship", "Volunteer mentors, 1 hr/month"], ["partners", "Companies to host interns"]], offer: [["talent", "Trained junior talent from our programs"]] },
  michael: { seek: [["cofounder", "A designer co-founder"]], offer: [["talent", "Next.js & Django, nights and weekends"]] },
  jonas: { seek: [["customers", "Brands & editorial clients"]], offer: [["collab", "Event & portrait photography"]] },
  omar: { seek: [["partners", "Software to digitize customs paperwork"]], offer: [["advice", "Freight along the Djibouti corridor"]] },
  daniel: { seek: [["partners", "Industry partners to deploy Amharic NLP"], ["talent", "Research interns"]], offer: [["advice", "Amharic & Tigrinya NLP"], ["mentorship", "Research supervision"]] },
  kenji: { seek: [["partners", "Startups working on manufacturing software"]], offer: [["advice", "Lean manufacturing & kaizen"]] },
  mei: { seek: [["funding", "Series A for PAYG solar"], ["talent", "A CFO and a data analyst"]], offer: [["advice", "PAYG finance & field ops"]] },
  matias: { seek: [["collab", "Open source projects to join"]], offer: [["mentorship", "Rust & event-driven systems"]] },
  sofia: { seek: [["customers", "Founders raising cross-border rounds"]], offer: [["advice", "Free first legal consult: incorporation & ESOPs"]] },
};
const soJ = (items: SO) => JSON.stringify(items.map(([c, t]) => ({ c, t })));

type E = { slug: string; title: string; tagline: string; description: string; category: string; cover: string; venue: string; address: string; city: string; startsAt: Date; endsAt: Date; capacity?: number; tags: string[]; organizer: string; guests: number; live?: boolean; agenda?: Array<[string, number, number, string?, string?]>; announcements?: Array<[string, boolean]> };

const now = new Date();
const today = (h: number, m: number) => { const d = new Date(now); d.setHours(h, m, 0, 0); return d; };
const yesterday = (h: number, m = 0) => { const d = today(h, m); d.setDate(d.getDate() - 1); return d; };
const tomorrow = (h: number, m = 0) => { const d = today(h, m); d.setDate(d.getDate() + 1); return d; };
const events: E[] = [
  {
    slug: "ethiopian-diaspora-investor-mixer", title: "Ethiopian Diaspora Investor Mixer", tagline: "Founders building in Ethiopia meet investors flying in for Meskel week.",
    description: "Every September the diaspora comes home for Meskel, and for one evening we put founders and investors in the same room.\n\nExpect 80 people: founders raising pre-seed to Series A, angels and fund managers from Addis, Nairobi, DC and London, plus a few operators who just like a good conversation.\n\nFormat: short founder lightning pitches (90 seconds, no slides), then two hours of open networking. Drinks and injera bites included. Tell us what you're looking for when you join so we can point you to the right people.",
    category: "business", cover: "cheers", venue: "Sheraton Addis, Lalibela Ballroom", address: "Taitu Street, Kirkos", city: "Addis Ababa", capacity: 120, tags: ["investors", "diaspora", "fundraising"], organizer: "dawit", guests: 24, live: true,
    // Runs all day today so the demo always has a live event
    startsAt: today(8, 0), endsAt: today(23, 30),
    agenda: [["Doors & drinks", 9, 9.75, undefined, "Lobby bar"], ["Welcome from iConnect", 9.75, 10, "Dawit Alemu", "Main room"], ["Founder lightning pitches", 10, 11.25, "12 founders", "Main room"], ["Open networking", 11.25, 14.5, undefined, "Ballroom & terrace"], ["Closing toast", 14.5, 15, undefined, "Terrace"]],
    announcements: [["Pitches are starting in the main room — grab a seat! Investors, look for the purple 'Investing' badge on the guest list to find each other.", true], ["Coffee corner is at the back by the terrace door. Best spot for a quiet 10-minute chat.", false]],
  },
  {
    slug: "founders-coffee-ceremony", title: "Founders Coffee Ceremony", tagline: "Three rounds of buna, forty founders, zero slides.",
    description: "A traditional coffee ceremony — abol, tona, baraka — with the people building companies in Addis.\n\nWe keep it small on purpose. No pitches, no panels. Just good coffee, kolo, and honest conversation about what's working and what isn't. Bring a problem you're stuck on; someone in the room has solved it.\n\nHosted at Tomoca's original Piassa branch, open only for us that morning.",
    category: "culture", cover: "coffee-ceremony", venue: "Tomoca Coffee, Piassa", address: "Wavel Street, Piassa", city: "Addis Ababa", capacity: 40, tags: ["founders", "coffee", "intimate"], organizer: "hanna", guests: 16,
    // Always tomorrow morning, so the demo user has an upcoming event with "Your 5 to meet".
    startsAt: tomorrow(9, 0), endsAt: tomorrow(11, 30),
    agenda: [["Abol — first round", 0, 0.75], ["Tona — second round, table swap", 0.75, 1.5], ["Baraka — third round & closing", 1.5, 2.5]],
    announcements: [["Please arrive by 9:00 — the ceremony starts on time and the roasting is the best part.", true]],
  },
  {
    slug: "meskel-eve-bonfire-networking", title: "Meskel Eve Bonfire & Networking", tagline: "Demera, candles, and the whole Addis tech scene in one square.",
    description: "Before the big bonfire at Meskel Square, we gather the tech and creative community for an early evening of networking with a view of the demera.\n\nOpen to everyone: founders, engineers, designers, creators, students. Wear white if you like. We'll have a spot marked with iConnect flags on the eastern stands.\n\nJoin via the QR so you can see who's coming and find your people in the crowd.",
    category: "social", cover: "meskel-square", venue: "Meskel Square, Eastern stands", address: "Meskel Square", city: "Addis Ababa", tags: ["meskel", "community", "outdoors"], organizer: "dawit", guests: 22,
    startsAt: daysAgo(49, 16, 0), endsAt: daysAgo(49, 19, 30),
    announcements: [["Look for the green iConnect flags on the eastern stands. We're near the top, row 14.", true]],
  },
  {
    slug: "women-in-tech-ethiopia-meetup", title: "Women in Tech Ethiopia — Monthly Meetup", tagline: "Talks, mentoring circles and hiring tables, every first Saturday.",
    description: "Our monthly meetup for women building, designing, researching and leading in Ethiopian tech.\n\nThis month: a talk on negotiating your first senior role, three mentoring circles (engineering, product, founding), and a hiring table where companies that are actively hiring can meet candidates.\n\nAllies welcome at the hiring table and the talk. Mentoring circles are for women only.",
    category: "tech", cover: "women-in-tech", venue: "iceaddis", address: "Bole Road, next to Millennium Hall", city: "Addis Ababa", capacity: 80, tags: ["women in tech", "mentoring", "hiring"], organizer: "selam", guests: 18,
    startsAt: daysAgo(42, 14, 0), endsAt: daysAgo(42, 17, 30),
    agenda: [["Talk: Negotiating your first senior role", 0, 0.75, "Rahel Demissie", "Main hall"], ["Mentoring circles", 0.75, 2, undefined, "Breakout rooms"], ["Hiring table & open networking", 2, 3.5, undefined, "Courtyard"]],
  },
  {
    slug: "addis-tech-summit-2026", title: "Addis Tech Summit 2026", tagline: "Two days, 1,200 people, everyone who's building something in Ethiopia.",
    description: "The largest gathering of Ethiopia's technology ecosystem. Keynotes from founders who've scaled across Africa, a startup expo with 60 booths, investor office hours, and a hiring hall with 30 companies.\n\nDay one is talks and the expo. Day two is workshops and one-on-one meetings.\n\nWith iConnect, you can see the guest list before you arrive, book meetups at specific booths, and get matched with the people you should meet across both days.",
    category: "tech", cover: "addis-skyline-night", venue: "Millennium Hall", address: "Bole Road", city: "Addis Ababa", capacity: 1200, tags: ["summit", "startups", "hiring", "investors"], organizer: "dawit", guests: 28,
    startsAt: daysAgo(35, 8, 30), endsAt: daysAgo(34, 18, 0),
    agenda: [["Registration & coffee", 0, 1, undefined, "Main entrance"], ["Opening keynote: Building for the next 100 million users", 1, 1.75, "Meron Tadesse", "Main stage"], ["Panel: Payments interoperability in Ethiopia", 2, 3, "Henok Mulugeta, Samuel Worku", "Main stage"], ["Startup expo opens", 3, 9, undefined, "Expo hall"], ["Investor office hours", 4, 7, undefined, "Room B"], ["Day 2: Workshops", 24, 30, undefined, "Rooms A–D"]],
    announcements: [["Early-bird registration closes soon. Tell your team to join via the link so they show up on the guest list.", true]],
  },
  {
    slug: "entoto-sunrise-hike-network", title: "Entoto Sunrise Hike & Network", tagline: "Two hours uphill with people worth talking to.",
    description: "We meet at the Entoto Park gate at 6:15, walk up through the eucalyptus to the viewpoint, and have coffee and breakfast at the top while the city wakes up.\n\nGreat for people who hate loud networking events. The conversations on the way up are the point. Moderate pace, about 6km round trip.\n\nBring water, a light jacket, and something you want advice on.",
    category: "outdoors", cover: "entoto-view", venue: "Entoto Park, Main gate", address: "Entoto Road", city: "Addis Ababa", capacity: 30, tags: ["hiking", "morning", "small group"], organizer: "liya", guests: 14,
    startsAt: daysAgo(32, 6, 15), endsAt: daysAgo(32, 9, 30),
  },
  {
    slug: "design-addis-product-design-meetup", title: "Design Addis: Product Design Meetup", tagline: "Critique night. Bring a screen, leave with better ones.",
    description: "A working session for product and brand designers. Three teams show live work — a mobile banking onboarding flow, a logistics dispatch dashboard, and a coffee export brand — and the room critiques.\n\nEngineers who care about design are very welcome; half the best feedback usually comes from you.\n\nAfterwards: pizza, and a Figma plugin swap.",
    category: "design", cover: "wireframes", venue: "ALX Tech Hub", address: "Bole Medhanialem", city: "Addis Ababa", capacity: 50, tags: ["design", "critique", "figma"], organizer: "selam", guests: 15,
    startsAt: daysAgo(21, 18, 0), endsAt: daysAgo(21, 21, 0),
    agenda: [["Critique 1: Mobile banking onboarding", 0, 0.75, "Selamawit Bekele"], ["Critique 2: Dispatch dashboard", 0.75, 1.5, "Hanna Tesfaye"], ["Critique 3: Coffee export brand", 1.5, 2.25, "Tsion Fikre"], ["Pizza & plugin swap", 2.25, 3]],
  },
  {
    slug: "taste-of-addis-culinary-founders-dinner", title: "Taste of Addis: Culinary Founders Dinner", tagline: "A long table, a big mesob, and the people reinventing Ethiopian food.",
    description: "Restaurant owners, food-tech founders, coffee exporters, chefs and the investors who love them, around one long table.\n\nWe eat family style — a proper mesob with doro wat, kitfo, shiro and fresh injera — and every course comes with a two-minute story from someone at the table.\n\nSeats are limited to 36. Tell us what you're working on when you join so we can seat you next to the right person.",
    category: "culture", cover: "injera", venue: "Kategna Restaurant", address: "Bole, behind Edna Mall", city: "Addis Ababa", capacity: 36, tags: ["food", "dinner", "founders"], organizer: "girma", guests: 13,
    startsAt: daysAgo(17, 19, 0), endsAt: daysAgo(17, 22, 30),
  },
  {
    slug: "fintech-night-addis", title: "Fintech Night Addis", tagline: "Payments, lending, remittances — and everyone building them.",
    description: "A monthly evening for the fintech community. This edition: interoperability and what the new national switch means for startups, a fireside chat with a mobile money product lead, and a demo corner for early-stage teams.\n\nBanks, telcos, startups and regulators all show up. Come with questions.",
    category: "business", cover: "addis-lights", venue: "Hyatt Regency Addis, Rooftop", address: "Meskel Square", city: "Addis Ababa", capacity: 150, tags: ["fintech", "payments", "regulation"], organizer: "henok", guests: 20,
    startsAt: daysAgo(14, 18, 30), endsAt: daysAgo(14, 21, 30),
    agenda: [["Fireside: Merchant payments at scale", 0.25, 1, "Henok Mulugeta, Samuel Worku", "Rooftop stage"], ["Demo corner", 1, 2, undefined, "East side"], ["Networking", 2, 3, undefined, "Rooftop"]],
  },
  {
    slug: "bahir-dar-agritech-expo", title: "Bahir Dar AgriTech Expo", tagline: "Where farmers, founders and funders meet on the shores of Lake Tana.",
    description: "Two days of demos and deals for agricultural technology in the Amhara region. Drone mapping, cold chain, USSD marketplaces, irrigation sensors, and the cooperatives that use them.\n\nDay one: expo and field visits to two cooperatives outside the city. Day two: investor matchmaking and a policy roundtable with the regional bureau.\n\nTransport from Addis available; ask the organizer.",
    category: "impact", cover: "bahirdar-lake", venue: "Bahir Dar University, Peda Campus", address: "Bahir Dar", city: "Bahir Dar", tags: ["agritech", "expo", "cooperatives"], organizer: "yonas", guests: 12,
    startsAt: daysAgo(7, 9, 0), endsAt: daysAgo(6, 17, 0),
  },
  {
    slug: "lake-hawassa-startup-retreat", title: "Lake Hawassa Startup Retreat", tagline: "Three days by the lake to work on the business, not in it.",
    description: "Twenty founders, a lakeside resort, and a schedule built around deep work and honest conversations.\n\nMornings are silent work blocks. Afternoons are peer sessions — pricing, hiring, fundraising — led by founders who've done it. Evenings are fish at the lake and nothing structured.\n\nApplications close three days before. You'll be matched with a peer group of four before you arrive.",
    category: "tech", cover: "hawassa-sunset", venue: "Haile Resort Hawassa", address: "Lakeside, Hawassa", city: "Hawassa", capacity: 24, tags: ["retreat", "founders", "deep work"], organizer: "martha", guests: 11,
    startsAt: daysOut(3, 15, 0), endsAt: daysOut(5, 12, 0),
  },
  {
    slug: "great-ethiopian-run-warm-up-social", title: "Great Ethiopian Run Warm-up Social", tagline: "Pre-race pasta night for the startup runners.",
    description: "The night before the 10k, we carb-load together. Runners from tech companies across Addis, plus anyone cheering. Swap bibs, plan meeting points, and talk about anything but work for once.\n\nWear your company shirt if you have one. Prize for the best one.",
    category: "outdoors", cover: "friends-outside", venue: "Ghion Hotel, Garden", address: "Ras Desta Damtew Street", city: "Addis Ababa", tags: ["running", "social", "10k"], organizer: "liya", guests: 12,
    startsAt: daysOut(8, 18, 0), endsAt: daysOut(8, 21, 0),
  },
  {
    slug: "lalibela-heritage-tourism-forum", title: "Lalibela Heritage & Tourism Forum", tagline: "Building the future of Ethiopian tourism, in the town that defines it.",
    description: "Tour operators, hoteliers, guides, travel-tech founders and heritage experts gather in Lalibela for a day on the future of tourism after the reopening.\n\nSessions on digital booking, responsible tourism, guide training, and what international travelers actually search for. Ends with a guided walk to Bete Giyorgis at golden hour.",
    category: "culture", cover: "lalibela", venue: "Maribela Hotel, Conference room", address: "Lalibela", city: "Lalibela", tags: ["tourism", "heritage", "travel tech"], organizer: "sara", guests: 10,
    startsAt: daysOut(13, 9, 0), endsAt: daysOut(13, 18, 0),
  },
  {
    slug: "addis-startup-week-closing-party", title: "Addis Startup Week — Closing Party", tagline: "Five days of talks, one night to celebrate.",
    description: "The closing party for Addis Startup Week 2026. Music, drinks and 300 people from every corner of the ecosystem.\n\nThanks to everyone who came, spoke and volunteered. See you next year.",
    category: "social", cover: "party-lights", venue: "Skylight Hotel, Terrace", address: "Bole Airport Road", city: "Addis Ababa", tags: ["party", "startup week"], organizer: "dawit", guests: 26,
    startsAt: daysAgo(70, 19, 0), endsAt: daysAgo(70, 23, 30),
  },
  {
    slug: "addis-founders-breakfast", title: "Addis Founders Breakfast", tagline: "Firfir, coffee and forty founders before the workday starts.",
    description: "A monthly breakfast for founders building in Addis. No stage, no slides — just tables of six and a prompt card on each.\n\nThis month's prompt: what's the one thing you need that someone in this room could give you?",
    category: "business", cover: "coffee-cup", venue: "Kaldi's Coffee, Bole", address: "Bole Road", city: "Addis Ababa", tags: ["founders", "breakfast"], organizer: "hanna", guests: 18,
    startsAt: yesterday(7, 30), endsAt: yesterday(10, 0),
  },
  {
    slug: "iconnect-launch-party", title: "iConnect Launch Party", tagline: "The first event where everyone already knew who to talk to.",
    description: "We launched iConnect with 60 friends of the project. Every guest joined by scanning the QR at the door, and by the end of the night 41 meetups had been set up in the app.\n\nThank you for being early.",
    category: "social", cover: "toast", venue: "Fendika Cultural Center", address: "Kazanchis", city: "Addis Ababa", tags: ["launch", "community"], organizer: "dawit", guests: 20,
    startsAt: daysAgo(63, 18, 30), endsAt: daysAgo(63, 22, 0),
  },
];

const JOIN_QS: Record<string, Array<{ id: string; label: string; type: string; options: string[]; public: boolean }>> = {
  "ethiopian-diaspora-investor-mixer": [
    { id: "stage", label: "What stage is your company at?", type: "single", options: ["Idea", "Pre-seed", "Seed", "Series A+", "Not a founder"], public: true },
    { id: "heard", label: "How did you hear about the mixer?", type: "single", options: ["Friend", "LinkedIn", "Telegram", "iConnect"], public: false },
    { id: "sectors", label: "Which sectors are you into?", type: "multi", options: ["Fintech", "Agritech", "Health", "Logistics", "Climate"], public: true },
  ],
  "addis-tech-summit-2026": [
    { id: "track", label: "Which track are you most excited about?", type: "single", options: ["Payments", "AI", "Hiring", "Founders"], public: false },
    { id: "diet", label: "Any dietary needs?", type: "text", options: [], public: false },
  ],
};

const goalPool = ["meet_founders", "find_job", "hire", "raise", "invest", "learn", "partners", "friends"];
const intentsByStatus: Record<string, string[]> = {
  HIRING: ["Hiring a senior backend engineer — come find me", "Looking for a product designer to join us full-time", "We're hiring 3 engineers this quarter", "Building out the ops team, want to meet operators"],
  OPEN_TO_WORK: ["Looking for my next role at a product company", "Open to backend roles, ideally fintech", "Exploring senior roles or a co-founder seat", "Would love an internship or junior role"],
  RAISING: ["Raising a seed round — happy to share the deck", "Looking for investors who understand agriculture", "Raising, and looking for a CTO", "Want to meet angels writing $25k+ cheques"],
  INVESTING: ["Looking for pre-seed teams with traction outside Addis", "Meeting founders in fintech and agritech", "Here to meet 5 founders I haven't met yet"],
  NETWORKING: ["Here to meet people building interesting things", "Looking for collaborators on a side project", "Want to compare notes with other operators", "Curious about what everyone is working on", "Here for the coffee and good conversations", "Looking for a mentor in product"],
};

async function main() {
  console.log("Resetting database…");
  await db.circleRead.deleteMany(); await db.circleMessage.deleteMany(); await db.circleRecord.deleteMany(); await db.circleMember.deleteMany(); await db.circle.deleteMany();
  await db.meetPick.deleteMany(); await db.kudos.deleteMany(); await db.meeting.deleteMany(); await db.questionHelper.deleteMany(); await db.questionVote.deleteMany(); await db.eventQuestion.deleteMany();
  await db.connection.deleteMany(); await db.announcement.deleteMany(); await db.agendaItem.deleteMany(); await db.meetupRequest.deleteMany();
  await db.message.deleteMany(); await db.attendance.deleteMany(); await db.event.deleteMany(); await db.session.deleteMany(); await db.verificationCode.deleteMany(); await db.user.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const users = new Map<string, { id: string; name: string }>();
  for (const p of people) {
    const u = await db.user.create({ data: {
      email: p.email, name: p.name, passwordHash, emailVerified: true, image: av(p.key), headline: p.headline, title: p.title, company: p.company, city: p.city,
      industry: p.industry, bio: p.bio, status: p.status, roles: J(p.roles), skills: J(p.skills), interests: J(p.interests), lookingFor: J(p.lookingFor),
      seeking: soJ(SEEK_OFFER[p.key]?.seek ?? []), offering: soJ(SEEK_OFFER[p.key]?.offer ?? []),
      linkedin: p.linkedin, website: p.website, onboarded: true, createdAt: new Date(now.getTime() - Math.floor(rand() * 60) * 864e5),
    } });
    users.set(p.key, { id: u.id, name: u.name });
  }
  console.log(`Created ${users.size} people`);

  const eventIds = new Map<string, string>();
  const attendeesByEvent = new Map<string, string[]>();
  for (const e of events) {
    const org = users.get(e.organizer)!;
    const ev = await db.event.create({ data: {
      slug: e.slug, title: e.title, tagline: e.tagline, description: e.description, category: e.category, coverImage: cv(e.cover), venue: e.venue, address: e.address,
      city: e.city, startsAt: e.startsAt, endsAt: e.endsAt, capacity: e.capacity ?? null, tags: J(e.tags), organizerId: org.id, questions: JSON.stringify(JOIN_QS[e.slug] ?? []), createdAt: new Date(Math.min(now.getTime(), e.startsAt.getTime()) - 30 * 864e5),
    } });
    eventIds.set(e.slug, ev.id);
    const past = e.endsAt < now;
    const live = e.startsAt <= now && e.endsAt >= now;
    const others = people.map((p) => p.key).filter((k) => k !== e.organizer);
    const chosen = [e.organizer, ...pick(others, e.guests - 1)];
    attendeesByEvent.set(e.slug, chosen);
    const created = Math.min(now.getTime(), e.startsAt.getTime()) - 21 * 864e5;
    const span = Math.max(1, Math.min(now.getTime(), e.startsAt.getTime()) - created);
    for (const key of chosen) {
      const p = people.find((x) => x.key === key)!;
      const isOrg = key === e.organizer;
      const goals = isOrg ? [] : pick(goalPool, 1 + Math.floor(rand() * 3));
      const intents = intentsByStatus[p.status];
      const joinedAt = new Date(created + Math.pow(rand(), 0.6) * span);
      const checkedIn = (past && rand() < 0.75) || (live && rand() < 0.6) || (live && isOrg);
      const answers: Record<string, string | string[]> = {};
      for (const q of JOIN_QS[e.slug] ?? []) {
        if (isOrg || rand() < 0.15) continue;
        if (q.type === "single") answers[q.id] = q.id === "stage" ? (p.roles.includes("Founder") ? ["Pre-seed", "Seed", "Series A+"][Math.floor(rand() * 3)] : "Not a founder") : q.options[Math.floor(rand() * q.options.length)];
        else if (q.type === "multi") answers[q.id] = pick(q.options, 1 + Math.floor(rand() * 2));
        else if (rand() < 0.3) answers[q.id] = ["Vegetarian", "No pork", "Fasting — vegan please"][Math.floor(rand() * 3)];
      }
      await db.attendance.create({ data: {
        userId: users.get(key)!.id, eventId: ev.id, joinedAt, goals: J(goals), intent: isOrg ? "Hosting this event" : rand() < 0.7 ? intents[Math.floor(rand() * intents.length)] : null,
        checkedInAt: checkedIn ? new Date(e.startsAt.getTime() + rand() * 45 * 60e3) : null,
        goalTarget: isOrg ? null : rand() < 0.8 ? [3, 5, 5, 8][Math.floor(rand() * 4)] : null,
        answers: JSON.stringify(answers),
      } });
    }
    for (const [title, s, en, speaker, location] of e.agenda ?? []) {
      await db.agendaItem.create({ data: { eventId: ev.id, title, speaker, location, startsAt: new Date(e.startsAt.getTime() + s * 3600e3), endsAt: new Date(e.startsAt.getTime() + en * 3600e3) } });
    }
    for (const [body, pinned] of e.announcements ?? []) {
      await db.announcement.create({ data: { eventId: ev.id, body, pinned, createdAt: new Date(now.getTime() - rand() * 3 * 864e5) } });
    }
  }
  console.log(`Created ${events.length} events`);

  // Conversations
  const uid = (k: string) => users.get(k)!.id;
  const eid = (s: string) => eventIds.get(s)!;
  const keyOf = (id: string) => [...users].find(([, u]) => u.id === id)?.[0];
  const convo = async (a: string, b: string, event: string, lines: string[], start: Date) => {
    let t = start.getTime();
    for (let i = 0; i < lines.length; i++) {
      const fromA = i % 2 === 0;
      t += (3 + Math.floor(rand() * 20)) * 60e3;
      await db.message.create({ data: { senderId: uid(fromA ? a : b), recipientId: uid(fromA ? b : a), eventId: eid(event), body: lines[i], createdAt: new Date(t), readAt: i === lines.length - 1 && !fromA ? null : new Date(t + 60e3) } });
    }
  };
  const h = (n: number) => new Date(now.getTime() - n * 3600e3);
  await convo("meron", "dawit", "ethiopian-diaspora-investor-mixer", [
    "iConnect Dawit! Just joined the mixer. Love that I can see who's raising before I arrive.",
    "Meron! Great to have you. Hanna from Gebeya Logistics and Tomas from Kemer Pay are both raising — I'll point them your way.",
    "Perfect. I'll be near the coffee corner from 6. Send them over.",
    "Done. Also Yonas (Ashewa, agritech in Bahir Dar) is coming — I think you'd like him.",
    "Agritech with real traction outside Addis? Yes please. See you tonight.",
  ], h(30));
  await convo("hanna", "kaleb", "ethiopian-diaspora-investor-mixer", [
    "Hi Kaleb! I saw you're open to backend roles. We're scaling Gebeya Logistics to two new cities and need someone to own our dispatch system. Go + Postgres, sound familiar?",
    "Hi Hanna — very familiar. Settlement service at Chapa was Go/Postgres. What does the dispatch stack look like now?",
    "Honest answer: a Django monolith that's held up surprisingly well, and a rider app in Flutter. We need someone to design what comes next.",
    "That's the kind of problem I'm looking for. Are you at the mixer tonight?",
    "Yes! Let's do 15 minutes at the terrace. I'll send a meetup request.",
  ], h(20));
  await convo("tomas", "sofia", "ethiopian-diaspora-investor-mixer", [
    "Sofia, hi — fellow returnee here. I'm raising a seed with a US investor and getting confused about the local entity structure. Is that your thing?",
    "Very much my thing. Most diaspora founders end up with a Delaware parent and an Ethiopian subsidiary. Happy to walk you through it — first chat is on me.",
    "Amazing. Tonight, or coffee this week?",
  ], h(8));
  await convo("samuel", "abel", "ethiopian-diaspora-investor-mixer", [
    "Abel — Samuel from Chapa. Your SRE profile is exactly what we're missing. We're on AWS with Terraform and our on-call is... character-building.",
    "Ha, I know that feeling well. Happy to talk. What's the team size on infra?",
    "Two people for 40 engineers. So you'd have a lot of room. Let's find each other tonight — I'll be by the pitches.",
  ], h(5));
  await convo("bethel", "daniel", "addis-tech-summit-2026", [
    "Professor Tekle, I'm a final-year student at AAU and I've been using your Amharic dataset for my thesis. Would love to say hi at the summit.",
    "Bethel, wonderful — I remember your hackathon project. We're taking two research interns this semester. Come find me after my panel on day two.",
    "I will! Thank you so much.",
  ], h(50));
  await convo("selam", "eyob", "design-addis-product-design-meetup", [
    "Eyob! Saw you're into design systems. We're rebuilding ours at Kifiya in Figma and want engineers involved from day one. Interested in critiquing at the meetup?",
    "Absolutely. Token-based, I hope? I've been burned by design systems that are just a sticker sheet.",
    "Token-based, with a proper theming layer. Bring your opinions.",
  ], h(70));
  await convo("yonas", "anna", "bahir-dar-agritech-expo", [
    "Anna, hello from Bahir Dar. Ashewa now has 12,000 farmers on the platform and a cold-chain truck that pays for itself. I'd love to show you the operation in person at the expo — we're doing field visits to two cooperatives.",
    "Yonas, this is exactly what I'm in Ethiopia for. Count me in for the field visit. Can you send some numbers before then?",
    "Sending the deck and a one-pager tonight. Thank you!",
  ], h(90));
  await convo("liya", "nahom", "meskel-eve-bonfire-networking", [
    "Nahom, we should shoot something at the Meskel bonfire. The light is incredible and nobody has done a proper founder story around it.",
    "I was literally thinking the same. Let's meet at the stands at 5 and scout it.",
  ], h(15));
  await convo("dawit", "michael", "iconnect-launch-party", [
    "Michael, thanks for coming to the launch! Your recipe app — is it still live?",
    "Still live, 8k users, still ugly. Which is why I'm looking for a designer co-founder.",
    "Tsion Fikre is at the Diaspora Mixer next week. Brand designer, loves food. I'll introduce you.",
  ], h(300));
  console.log("Created conversations");

  // Meetups
  const meet = async (from: string, to: string, event: string, offsetMin: number, spot: string, note: string, status: string) => {
    const ev = events.find((e) => e.slug === event)!;
    await db.meetupRequest.create({ data: { fromId: uid(from), toId: uid(to), eventId: eid(event), proposedAt: new Date(ev.startsAt.getTime() + offsetMin * 60e3), spot, note, status } });
  };
  await meet("hanna", "kaleb", "ethiopian-diaspora-investor-mixer", 180, "Outside terrace", "15 minutes on the dispatch system rebuild", "ACCEPTED");
  await meet("meron", "yonas", "ethiopian-diaspora-investor-mixer", 200, "Coffee corner", "Tell me about the cold-chain unit economics", "ACCEPTED");
  await meet("tomas", "dawit", "ethiopian-diaspora-investor-mixer", 240, "Lounge area", "Would love your intro to Meron", "PENDING");
  await meet("samuel", "abel", "ethiopian-diaspora-investor-mixer", 150, "Main stage entrance", "Quick chat about the SRE role", "PENDING");
  await meet("liya", "nahom", "meskel-eve-bonfire-networking", 60, "Eastern stands, row 14", "Scout the shot before the bonfire", "ACCEPTED");
  await meet("bethel", "daniel", "addis-tech-summit-2026", 26 * 60, "Room B", "About the research internship", "PENDING");
  await meet("michael", "tsion", "ethiopian-diaspora-investor-mixer", 220, "Food area", "Dawit said we should talk — recipe app + branding", "PENDING");
  console.log("Created meetups");

  // Demo user's saved people with notes
  const save = async (owner: string, target: string, event: string, note: string) => db.connection.create({ data: { ownerId: uid(owner), targetId: uid(target), eventId: eid(event), note } });
  await save("dawit", "meron", "ethiopian-diaspora-investor-mixer", "Wants intros to fintech + agritech founders. Cheques $25–100k. Follow up after Meskel.");
  await save("dawit", "hanna", "iconnect-launch-party", "Hiring backend. Introduced her to Kaleb — check if it worked out.");
  await save("dawit", "samuel", "iconnect-launch-party", "Could sponsor the summit hiring hall. Ask before the summit.");
  await save("dawit", "sofia", "addis-startup-week-closing-party", "Offered a free legal clinic at the next meetup.");
  await save("meron", "yonas", "ethiopian-diaspora-investor-mixer", "Field visit at Bahir Dar expo. Ask for the cold-chain numbers.");
  await save("hanna", "kaleb", "ethiopian-diaspora-investor-mixer", "Strong. Terrace chat went well. Send offer draft Monday.");
  console.log("Created connections");


  // ---- Questions board (live mixer) ----
  const mixer = "ethiopian-diaspora-investor-mixer";
  const mixerIds = new Set(attendeesByEvent.get(mixer)!);
  const inMixer = (k: string) => mixerIds.has(k);
  // Make sure the demo cast is at the mixer so the story holds together.
  for (const k of ["meron", "hanna", "kaleb", "tomas", "sofia", "yonas", "samuel", "abel", "rahel", "bethel", "martha", "sara", "michael", "jonas"]) {
    if (!inMixer(k)) { await db.attendance.create({ data: { userId: uid(k), eventId: eid(mixer), goals: J(["partners"]), goalTarget: 5, checkedInAt: h(3) } }); attendeesByEvent.get(mixer)!.push(k); mixerIds.add(k); }
  }
  const agendaPitches = await db.agendaItem.findFirst({ where: { eventId: eid(mixer), title: { contains: "pitches" } } });
  const voters = attendeesByEvent.get(mixer)!;
  const ask = async (author: string, kind: "STAGE" | "ROOM", body: string, votes: number, opts: { answered?: boolean; pinned?: boolean; agenda?: boolean; anonymous?: boolean; helpers?: string[]; minsAgo?: number } = {}) => {
    const by = inMixer(author) ? author : voters[1];
    const q = await db.eventQuestion.create({ data: { eventId: eid(mixer), authorId: uid(by), kind, body, anonymous: Boolean(opts.anonymous), agendaItemId: opts.agenda ? agendaPitches?.id : null,
      answeredAt: opts.answered ? h(0.5) : null, pinned: Boolean(opts.pinned), createdAt: new Date(now.getTime() - (opts.minsAgo ?? 60) * 60e3) } });
    for (const v of voters.filter((k) => k !== by).slice(0, votes)) await db.questionVote.create({ data: { questionId: q.id, userId: uid(v) } });
    for (const k of (opts.helpers ?? []).filter((k) => inMixer(k) && k !== by)) await db.questionHelper.create({ data: { questionId: q.id, userId: uid(k) } });
    return q;
  };
  await ask("yonas", "STAGE", "How are investors thinking about FX risk for companies earning in birr?", 11, { pinned: true, agenda: true, minsAgo: 90 });
  await ask("tomas", "STAGE", "What traction do you want to see before a pre-seed cheque in Ethiopia vs Kenya?", 8, { agenda: true, minsAgo: 75 });
  await ask("bethel", "STAGE", "Do diaspora angels invest in student founders, or should we wait until after graduation?", 5, { anonymous: true, minsAgo: 50 });
  await ask("kaleb", "STAGE", "How do you price equity for an engineer joining as employee #3?", 3, { minsAgo: 40 });
  await ask("martha", "STAGE", "Which health-tech models have actually worked outside the capital?", 6, { answered: true, minsAgo: 120 });
  await ask("hanna", "ROOM", "Anyone know a good accountant who understands startup payroll in Addis?", 0, { helpers: ["sofia", "rahel"], minsAgo: 70 });
  await ask("sara", "ROOM", "Looking for a photographer for a Lalibela shoot next month — recommendations?", 0, { helpers: ["jonas"], minsAgo: 35 });
  await ask("michael", "ROOM", "Who's been through a Delaware flip? Would love 10 minutes of war stories.", 0, { minsAgo: 15 });
  console.log("Created questions");

  // ---- "We met" + kudos ----
  const met = async (a: string, b: string, event: string, status: "CONFIRMED" | "PENDING", kudosAB?: string, kudosBA?: string, via = "tap") => {
    const ids = attendeesByEvent.get(event)!;
    if (!ids.includes(a) || !ids.includes(b) || a === b) return;
    if (await db.meeting.findFirst({ where: { eventId: eid(event), OR: [{ requesterId: uid(a), otherId: uid(b) }, { requesterId: uid(b), otherId: uid(a) }] } })) return;
    const m = await db.meeting.create({ data: { eventId: eid(event), requesterId: uid(a), otherId: uid(b), status, via, confirmedAt: status === "CONFIRMED" ? h(1 + rand() * 20) : null, createdAt: h(1 + rand() * 20) } });
    if (status === "CONFIRMED" && kudosAB) await db.kudos.create({ data: { meetingId: m.id, fromId: uid(a), toId: uid(b), kind: kudosAB } });
    if (status === "CONFIRMED" && kudosBA) await db.kudos.create({ data: { meetingId: m.id, fromId: uid(b), toId: uid(a), kind: kudosBA } });
  };
  await db.attendance.updateMany({ where: { eventId: eid(mixer), userId: uid("dawit") }, data: { goalTarget: null } });
  await met("meron", "dawit", mixer, "CONFIRMED", "intro", "helpful");
  await met("hanna", "kaleb", mixer, "CONFIRMED", "helpful", "insight", "scan");
  await met("tomas", "sofia", mixer, "CONFIRMED", "helpful");
  await met("samuel", "abel", mixer, "CONFIRMED", "fun", "helpful");
  await met("meron", "yonas", mixer, "CONFIRMED", "insight", "intro");
  await met("rahel", "kaleb", mixer, "CONFIRMED", "intro");
  await met("hanna", "meron", mixer, "CONFIRMED");
  await met("tomas", "dawit", mixer, "PENDING");
  await met("rahel", "dawit", mixer, "PENDING");
  const bf = "addis-founders-breakfast";
  if (!attendeesByEvent.get(bf)!.includes("dawit")) {
    await db.attendance.create({ data: { userId: uid("dawit"), eventId: eid(bf), goals: J(["meet_founders"]), goalTarget: 3, intent: "Meet three founders who run events", checkedInAt: yesterday(7, 40) } });
    attendeesByEvent.get(bf)!.push("dawit");
  } else {
    await db.attendance.updateMany({ where: { eventId: eid(bf), userId: uid("dawit") }, data: { goalTarget: 3, intent: "Meet three founders who run events" } });
  }
  // Returning guests: the demo user and Meron went to an event every month this autumn
  // (a streak, the On a Roll badge and a few levels' worth of XP).
  for (const [key, slugs] of [["dawit", ["fintech-night-addis", "lalibela-heritage-tourism-forum"]], ["meron", ["women-in-tech-ethiopia-meetup", "bahir-dar-agritech-expo", "addis-founders-breakfast"]]] as const) {
    for (const slug of slugs) {
      const ev = events.find((e) => e.slug === slug)!;
      if (ev.startsAt > now || attendeesByEvent.get(slug)!.includes(key)) continue;
      await db.attendance.create({ data: { userId: uid(key), eventId: eid(slug), goals: J(["meet_founders"]), checkedInAt: new Date(ev.startsAt.getTime() + 20 * 60e3) } });
      attendeesByEvent.get(slug)!.push(key);
    }
  }
  // Older events: give the demo cast some history (badges, giver score).
  for (const ev of ["addis-startup-week-closing-party", "iconnect-launch-party", "addis-founders-breakfast"]) {
    const ids = attendeesByEvent.get(ev)!;
    for (const a of ids) for (const b of pick(ids.filter((k) => k !== a), 2 + Math.floor(rand() * 3))) await met(a, b, ev, "CONFIRMED", rand() < 0.5 ? (rand() < 0.5 ? "helpful" : "intro") : undefined, rand() < 0.3 ? "insight" : undefined);
    if (ids.includes("dawit")) for (const other of ids.filter((k) => k !== "dawit").slice(0, 4)) await met("dawit", other, ev, "CONFIRMED", undefined, "intro");
  }
  console.log("Created meetings & kudos");

  // ---- "Your 5 to meet" ----
  // Same rules as the app (src/lib/five.ts): two-way fit, with a discount once a person is on 4+ lists.
  const seedFive = async (slug: string, metChance: number) => {
    const ev = await db.event.findUniqueOrThrow({ where: { slug }, select: { id: true, organizerId: true } });
    const atts = await db.attendance.findMany({ where: { eventId: ev.id, hidden: false }, include: { user: true } });
    const profiles = atts.map((a) => toMatchProfile(a.user, a));
    const load = new Map<string, number>();
    for (const a of atts) {
      if (a.userId === ev.organizerId) continue;
      const me = profiles.find((p) => p.id === a.userId)!;
      const picks = rankMutual(me, profiles.filter((p) => p.id !== a.userId))
        .map((m) => ({ m, adj: m.score - Math.max(0, (load.get(m.userId) ?? 0) - 4) * 6 }))
        .sort((x, y) => y.adj - x.adj).slice(0, 5);
      let rank = 0;
      for (const { m } of picks) {
        load.set(m.userId, (load.get(m.userId) ?? 0) + 1);
        await db.meetPick.create({ data: { eventId: ev.id, userId: a.userId, targetId: m.userId, rank: ++rank, createdAt: h(20) } });
        if (rand() < metChance) {
          const k = keyOf(a.userId), o = keyOf(m.userId);
          if (k && o) await met(k, o, slug, "CONFIRMED", rand() < 0.4 ? "helpful" : undefined);
        }
      }
    }
  };
  if (!attendeesByEvent.get("founders-coffee-ceremony")!.includes("dawit")) {
    await db.attendance.create({ data: { userId: uid("dawit"), eventId: eid("founders-coffee-ceremony"), goals: J(["meet_founders"]), goalTarget: 4, intent: "Find two founders to co-host a meetup series" } });
    attendeesByEvent.get("founders-coffee-ceremony")!.push("dawit");
  }
  await seedFive(mixer, 0.35);
  await seedFive("founders-coffee-ceremony", 0);
  console.log("Created 5-to-meet picks");

  // ---- Circles ----
  // Same grouping as the app (src/lib/circles.ts). The mixer has circles on, with one full
  // circle and some chat; the coffee ceremony (tomorrow) has them on so the demo user is a guest in one.
  const seedCircles = async (slug: string, size: number) => {
    const ev = await db.event.update({ where: { slug }, data: { circlesEnabled: true, circleSize: size }, select: { id: true, organizerId: true } });
    const atts = await db.attendance.findMany({ where: { eventId: ev.id, hidden: false, userId: { not: ev.organizerId } }, include: { user: true } });
    const scorer = pairScorer(atts.map((a) => toMatchProfile(a.user, a)));
    const company = new Map(atts.map((a) => [a.userId, a.user.company]));
    const groups = formGroups({ ids: atts.map((a) => a.userId), affinity: scorer.mutual, company: (id) => company.get(id), size });
    const spots = ["Terrace, left", "Window table", "By the coffee station", "Garden bench", "Lounge sofas", "Bar end", "Library corner"];
    const made: Array<{ id: string; ids: string[] }> = [];
    for (let i = 0; i < groups.length; i++) {
      const circle = await db.circle.create({ data: { eventId: ev.id, name: circleName(i + 1), spot: spots[i % spots.length], position: i + 1, createdAt: h(24) } });
      await db.circleMember.createMany({ data: groups[i].map((userId) => ({ circleId: circle.id, eventId: ev.id, userId })) });
      made.push({ id: circle.id, ids: groups[i] });
    }
    return made;
  };
  const mixerCircles = await seedCircles(mixer, 5);
  // Round 1 is under way with 14 minutes on the clock (the projector screen and guests' circle cards show it).
  await db.event.update({ where: { slug: mixer }, data: { circleRound: 1, circleRoundEndsAt: new Date(now.getTime() + 14 * 60e3), challengesOff: "[]" } });
  // One circle where everyone met everyone (a Full Circle for each of them).
  const fullCircle = mixerCircles.find((c) => !c.ids.includes(uid("meron"))) ?? mixerCircles[0];
  for (let i = 0; i < fullCircle.ids.length; i++) for (let j = i + 1; j < fullCircle.ids.length; j++) {
    const a = keyOf(fullCircle.ids[i]), b = keyOf(fullCircle.ids[j]);
    if (a && b) await met(a, b, mixer, "CONFIRMED", rand() < 0.3 ? "helpful" : undefined);
  }
  const say = async (circleId: string, lines: Array<[string, string, number]>) => {
    for (const [userId, body, minsAgo] of lines) await db.circleMessage.create({ data: { circleId, senderId: userId, body, createdAt: new Date(now.getTime() - minsAgo * 60e3) } });
  };
  const meronCircle = mixerCircles.find((c) => c.ids.includes(uid("meron")));
  if (meronCircle) {
    const [a, b] = meronCircle.ids.filter((id) => id !== uid("meron"));
    await say(meronCircle.id, [
      [uid("meron"), "Hi all! Meron, building cold-chain for dairy farms. Here to meet investors and anyone who's done logistics in the regions.", 140],
      ...(a ? [[a, "Welcome! I'll be at the terrace from 6. Happy to swap notes.", 120] as [string, string, number]] : []),
      ...(b ? [[b, "Same. Let's do a quick round of intros before the pitches start?", 95] as [string, string, number]] : []),
      [uid("meron"), "Perfect, see you at the terrace 👋", 90],
    ]);
  }
  const fcLines = fullCircle.ids.slice(0, 3);
  await say(fullCircle.id, fcLines.map((id, i) => [id, ["Great chatting with everyone — that's all of us met!", "Full circle 🎉 let's keep this chat going after tonight.", "Sending the deck I mentioned here tomorrow."][i], 30 - i * 8] as [string, string, number]));
  const coffee = await seedCircles("founders-coffee-ceremony", 4);
  const dawitCircle = coffee.find((c) => c.ids.includes(uid("dawit")));
  const other = dawitCircle?.ids.find((id) => id !== uid("dawit"));
  if (dawitCircle && other) await say(dawitCircle.id, [[other, "Looking forward to tomorrow! Anyone want to share a taxi from Bole?", 180]]);
  // Yesterday's breakfast sat people at tables of six, and those tables kept chatting
  // afterwards: the demo user's table shows up under Groups with unread messages.
  const breakfast = await seedCircles("addis-founders-breakfast", 6);
  const bfEnd = events.find((e) => e.slug === "addis-founders-breakfast")!.endsAt;
  const sinceEnd = Math.max(30, Math.round((now.getTime() - bfEnd.getTime()) / 60e3));
  const read = (circleId: string, userId: string, minsAgo: number) => db.circleRead.create({ data: { circleId, userId, lastReadAt: new Date(now.getTime() - minsAgo * 60e3) } });
  const dawitTable = breakfast.find((c) => c.ids.includes(uid("dawit")));
  if (dawitTable) {
    const [a, b, c] = dawitTable.ids.filter((id) => id !== uid("dawit"));
    await say(dawitTable.id, [
      ...(a ? [[a, "Morning all — I'm the one with the green notebook, near the window.", sinceEnd + 140] as [string, string, number]] : []),
      [uid("dawit"), "Found you! Grabbing a macchiato first.", sinceEnd + 130],
      ...(b ? [[b, "Thanks for a great table yesterday. Here's the supplier list I promised: shared drive link coming tonight.", Math.round(sinceEnd * 0.6)] as [string, string, number]] : []),
      ...(c ? [[c, "Same time next month? I'll bring the pilot numbers.", Math.round(sinceEnd * 0.2)] as [string, string, number]] : []),
    ]);
    await read(dawitTable.id, uid("dawit"), sinceEnd);
  }
  if (dawitCircle) await read(dawitCircle.id, uid("dawit"), 170);
  if (meronCircle) await read(meronCircle.id, uid("meron"), 100);
  console.log("Created circles & groups");

  // ---- Post-event outcomes (yesterday's breakfast + launch party) ----
  for (const ev of ["addis-founders-breakfast", "iconnect-launch-party", "addis-startup-week-closing-party"]) {
    const atts = await db.attendance.findMany({ where: { eventId: eid(ev), user: { email: { not: "demo@iconnect.events" } } }, include: { user: true } });
    const orgId = uid(events.find((e) => e.slug === ev)!.organizer);
    for (const a of atts) {
      if (a.userId === orgId || rand() < 0.3) continue;
      const r = rand();
      const outcome = r < 0.55 ? "YES" : r < 0.85 ? "PARTLY" : "NO";
      const notes: Record<string, string[]> = {
        YES: ["Met two engineers I'm interviewing next week.", "Found a pilot customer at my table!", "Got the intro I came for."],
        PARTLY: ["Great chats, but no investors at my table.", "Good energy — wish there was more time for 1:1s."],
        NO: ["Mostly people I already knew this time."],
      };
      await db.attendance.update({ where: { id: a.id }, data: { outcome, outcomeNote: rand() < 0.5 ? notes[outcome][Math.floor(rand() * notes[outcome].length)] : null, outcomeAt: new Date() } });
    }
  }
  // An accepted meetup from yesterday that the demo user hasn't followed up on yet.
  if (attendeesByEvent.get("addis-founders-breakfast")!.includes("dawit")) {
    const other = attendeesByEvent.get("addis-founders-breakfast")!.find((k) => k !== "dawit" && k !== "hanna")!;
    await meet("dawit", other, "addis-founders-breakfast", 45, "Coffee corner", "Five minutes after the prompt cards", "ACCEPTED");
  }
  console.log("Created outcomes");

  // --- Notifications for the demo user (Dawit) ---
  const demoId = uid("dawit");
  const notifs = [
    { userId: demoId, kind: "event_joined", title: "New attendee", body: "Hanna Tesfaye joined Addis Founders Breakfast", href: `/dashboard/addis-founders-breakfast`, imageUrl: av("hanna"), createdAt: daysAgo(1, 8, 12) },
    { userId: demoId, kind: "meeting_confirmed", title: "Meeting confirmed", body: "Kaleb Girma confirmed your 1:1 at table 5", href: `/e/addis-founders-breakfast/connect`, imageUrl: av("kaleb"), createdAt: daysAgo(1, 9, 5) },
    { userId: demoId, kind: "kudos", title: "Kudos received!", body: "Selamawit Bekele gave you kudos: Great Connector", href: `/e/addis-founders-breakfast/connect`, imageUrl: av("selam"), createdAt: daysAgo(0, 10, 30) },
    { userId: demoId, kind: "new_message", title: "New message", body: "Meron Tadesse: Hey Dawit, great event yesterday! Wanted to follow up on…", href: `/messages`, imageUrl: av("meron"), createdAt: daysAgo(0, 11, 15) },
    { userId: demoId, kind: "circle_match", title: "Circle formed!", body: "You're in Circle: Innovators for iConnect Launch Party", href: `/e/iconnect-launch-party/circle`, createdAt: daysAgo(0, 14, 0) },
    { userId: demoId, kind: "event_joined", title: "New attendee", body: "Liya Mekonnen joined iConnect Launch Party", href: `/dashboard/iconnect-launch-party`, imageUrl: av("liya"), createdAt: daysAgo(0, 15, 20) },
    { userId: demoId, kind: "meetup_accepted", title: "Meetup accepted", body: "Yonas Haile accepted your meetup for Addis Startup Week Closing Party", href: `/e/addis-startup-week-closing-party/connect`, imageUrl: av("yonas"), createdAt: daysAgo(0, 16, 45) },
    { userId: demoId, kind: "event_joined", title: "New attendee", body: "Bereket Assefa joined Addis Startup Week Closing Party", href: `/dashboard/addis-startup-week-closing-party`, imageUrl: av("bereket") },
  ];
  for (const n of notifs) {
    await db.notification.create({ data: n });
  }
  // Mark the first three as already read
  const created = await db.notification.findMany({ where: { userId: demoId }, orderBy: { createdAt: "asc" }, take: 3 });
  for (const c of created) await db.notification.update({ where: { id: c.id }, data: { readAt: new Date() } });
  console.log("Created notifications");

  console.log(`\nDone. Log in as demo@iconnect.events / ${PASSWORD} (every seeded account uses the same password).`);
}

main().then(() => db.$disconnect()).catch((e) => { console.error(e); process.exit(1); });

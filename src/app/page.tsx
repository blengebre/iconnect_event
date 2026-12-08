import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { AppNav, Footer } from "@/components/nav/app-nav";
import { EventCard } from "@/components/event/event-card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { upcomingEventsWhere } from "@/lib/events";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/landing/reveal";
import { PhoneFrame, BrowserFrame } from "@/components/landing/frames";
import { ArrowRight, Check, QrCode, Sparkles, MessageCircle, Coffee } from "lucide-react";

const STRIP = ["Coffee ceremonies", "Investor mixers", "Tech summits", "Design meetups", "Founder dinners", "Workshops", "Meskel bonfires", "Hackathons"];

export default async function LandingPage() {
  const [user, events] = await Promise.all([
    getCurrentUser(),
    db.event.findMany({ where: upcomingEventsWhere(), orderBy: { startsAt: "asc" }, take: 4, include: { _count: { select: { attendances: true } }, attendances: { take: 4, include: { user: { select: { name: true, image: true } } } } } }),
  ]);
  const cta = user ? "/home" : "/signup";

  return (
    <div className="min-h-dvh">
      <AppNav transparent />

      {/* 1. Hero: dark stage, loud headline, a collage of real rooms */}
      <section className="relative overflow-hidden bg-[#0a0a0b] text-white">
        <div className="absolute -left-32 top-1/4 h-[500px] w-[500px] rounded-full bg-emerald/20 blur-[120px]" aria-hidden />
        <div className="absolute -right-20 -top-20 h-[600px] w-[600px] rounded-full bg-accent/20 blur-[120px]" aria-hidden />
        <div className="absolute left-1/2 top-2/3 h-[400px] w-[400px] -translate-x-1/2 rounded-full bg-gold/10 blur-[100px]" aria-hidden />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-5 pb-20 pt-32 sm:px-6 sm:pt-40 lg:grid-cols-[1.05fr_1fr] lg:pb-28">
          <div>
            <p className="animate-fade-up eyebrow inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-gold"><span className="h-1.5 w-1.5 rounded-full bg-gold" /> Made in Addis Ababa</p>
            <h1 className="animate-fade-up delay-1 mt-6 text-[56px] font-extrabold leading-[0.88] tracking-[-0.055em] sm:text-[96px] lg:text-[112px]">
              Every guest,<br /><span className="text-[#ff5a3d]">connected.</span>
            </h1>
            <p className="animate-fade-up delay-2 mt-7 max-w-lg text-[18px] leading-relaxed text-white/70 sm:text-[20px]">Scan a QR at the door. See who&apos;s in the room. Meet the people you came for.</p>
            <div className="animate-fade-up delay-3 mt-9 flex flex-wrap gap-3">
              <Button href={cta} size="lg" className="bg-[#ff5a3d] hover:bg-[#ff7a61]">{user ? "Go to your events" : "Get started free"} <ArrowRight size={18} /></Button>
              <Button href={events.length ? "#events" : "/explore"} size="lg" variant="ghost" className="border-[1.5px] border-white/25 text-white hover:bg-white/10">See upcoming events</Button>
            </div>
            <div className="animate-fade-up delay-4 mt-10 flex items-center gap-3 text-[14px] text-white/60">
              <span className="inline-flex">
                {["hanna", "kaleb", "meron", "yonas"].map((n, i) => (
                  <span key={n} className="inline-flex" style={{ marginLeft: i ? -10 : 0 }}><Avatar name={n} src={`/images/avatars/${n}.jpg`} size={34} className="ring-2 ring-[#121110]" /></span>
                ))}
              </span>
              <span>Your next <b className="font-semibold text-white">great intro</b> is already in the room.</span>
            </div>
          </div>

          <div className="relative mx-auto mt-4 h-[420px] w-full max-w-[520px] sm:h-[540px] lg:mt-0">
            <div className="absolute left-0 top-6 h-[62%] w-[58%] -rotate-3 overflow-hidden rounded-[28px] shadow-lg">
              <Image src="/images/covers/coffee-ceremony.jpg" alt="Guests at a coffee ceremony" fill priority sizes="300px" className="object-cover" />
            </div>
            <div className="absolute right-0 top-0 h-[48%] w-[46%] rotate-3 overflow-hidden rounded-[28px] shadow-lg">
              <Image src="/images/covers/women-in-tech.jpg" alt="A women in tech meetup" fill priority sizes="260px" className="object-cover" />
            </div>
            <div className="absolute bottom-0 right-[6%] h-[46%] w-[56%] -rotate-2 overflow-hidden rounded-[28px] shadow-lg">
              <Image src="/images/covers/bar-mingle.jpg" alt="People mingling at an evening mixer" fill sizes="300px" className="object-cover" />
            </div>
            <div className="absolute -left-2 bottom-[18%] h-24 w-24 rounded-full bg-gold sm:h-28 sm:w-28" aria-hidden />

            {/* Floating product chips */}
            <div className="animate-fade-up delay-2 absolute left-[4%] top-[58%] w-[230px] rounded-2xl bg-white p-3.5 text-[#121110] shadow-lg">
              <div className="flex items-center gap-3">
                <Avatar name="Abel Tadesse" src="/images/avatars/abel.jpg" size={40} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-bold">Abel Tadesse</div>
                  <div className="truncate text-[12px] text-[#56534e]">DevOps · Open to work</div>
                </div>
                <span className="font-display text-[20px] font-extrabold tracking-[-0.04em] text-[#d93a24]">83%</span>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-[#fde8e2] px-2.5 py-1.5 text-[12px] font-semibold text-[#7a1a0c]"><Sparkles size={12} /> Mutual fit: you&apos;re hiring</div>
            </div>
            <div className="animate-fade-up delay-3 absolute right-[2%] top-[42%] inline-flex items-center gap-2 rounded-full bg-[#0b7d56] px-3.5 py-2 text-[13px] font-bold text-white shadow-lg">
              <Check size={15} strokeWidth={3} /> Checked in
            </div>
          </div>
        </div>
        <div className="tricolor h-2" />
      </section>

      {/* 2. Upcoming events, up front: the soonest one large, the next few beside it */}
      {events.length > 0 && (
        <section id="events" className="scroll-mt-20 mx-auto max-w-[1240px] px-5 py-20 sm:px-6 sm:py-28">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow text-accent">Happening soon</p><h2 className="mt-4 text-[40px] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-[56px]">Find your people.</h2></div>
            <Button href="/explore" variant="outline">All events <ArrowRight size={16} /></Button>
          </div>
          <EventCard event={events[0]} size="lg" priority />
          {events.length === 2 && <div className="mt-5"><EventCard event={events[1]} size="lg" /></div>}
          {events.length > 2 && <div className={cn("mt-5 grid gap-5", events.length === 3 ? "md:grid-cols-2" : "md:grid-cols-3")}>{events.slice(1).map((e) => <EventCard key={e.id} event={e} />)}</div>}
        </section>
      )}

      {/* 3. Marquee strip */}
      <section className="overflow-hidden bg-accent py-6 text-white" aria-label="Kinds of events">
        <div className="marquee flex w-max gap-12 whitespace-nowrap font-display text-[28px] font-extrabold tracking-[-0.03em] sm:text-[36px]">
          {[...STRIP, ...STRIP].map((t, i) => (
            <span key={i} className="inline-flex items-center gap-12">{t}<span className="h-2.5 w-2.5 rounded-full bg-gold/80" aria-hidden /></span>
          ))}
        </div>
      </section>

      {/* 4. Statement */}
      <section id="meet" className="mx-auto max-w-[1240px] px-5 py-28 sm:px-6 sm:py-40">
        <Reveal>
          <p className="eyebrow text-accent">The idea</p>
          <h2 className="mt-6 max-w-5xl text-[40px] font-extrabold leading-[0.96] tracking-[-0.045em] sm:text-[76px]">
            Don&apos;t leave without meeting the <span className="relative inline-block"><span className="relative z-10">one person</span><span className="absolute inset-x-0 bottom-[0.08em] h-[0.32em] bg-gold/90" aria-hidden /></span> you came for.
          </h2>
          <p className="mt-8 max-w-2xl text-[18px] leading-relaxed text-secondary sm:text-[22px]">Guests say who they are and who they want to meet. We do the introductions.</p>
        </Reveal>
      </section>

      {/* 5. Showcase A: For guests */}
      <section className="mx-auto max-w-[1240px] px-5 sm:px-6">
        <div className="grid items-center gap-14 overflow-hidden rounded-[40px] bg-accent-tint px-6 py-16 sm:px-14 sm:py-24 lg:grid-cols-2">
          <Reveal className="order-2 lg:order-1"><PhoneFrame src="/images/screens/matches-mobile.png" alt="People you should meet, ranked with reasons" /></Reveal>
          <Reveal className="order-1 lg:order-2" delay={0.1}>
            <p className="eyebrow text-accent">For guests</p>
            <h2 className="mt-4 text-[40px] font-extrabold leading-[0.96] tracking-[-0.045em] sm:text-[60px]">Know who<br />to meet.</h2>
            <p className="mt-6 max-w-lg text-[18px] leading-relaxed text-secondary">A ranked shortlist of the room, each with a reason and a one-tap opener.</p>
            <ul className="mt-9 grid gap-3 sm:grid-cols-3">
              {[["Explainable", "Every match says why."], ["Deterministic", "Same room, same ranking."], ["Private", "Only guests see the list."]].map(([t, b]) => (
                <li key={t} className="rounded-2xl bg-elevated p-4 shadow-sm transition-shadow duration-200 hover:shadow-md"><div className="text-[15px] font-bold">{t}</div><div className="mt-1.5 text-[14px] leading-relaxed text-secondary">{b}</div></li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 6. Showcase B: In the room */}
      <section className="mx-auto max-w-[1240px] px-5 pt-6 sm:px-6">
        <div className="grid items-center gap-14 overflow-hidden rounded-[40px] bg-gold-tint px-6 py-16 sm:px-14 sm:py-24 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow text-yellow">In the room</p>
            <h2 className="mt-4 text-[40px] font-extrabold leading-[0.96] tracking-[-0.045em] sm:text-[60px]">A guest list<br />that works.</h2>
            <p className="mt-6 max-w-lg text-[18px] leading-relaxed text-secondary">Filter by hiring, open to work, raising or investing. Message anyone. Propose a coffee.</p>
            <div className="mt-9 flex flex-wrap gap-2.5">
              {[[QrCode, "QR badge for every guest"], [MessageCircle, "Message anyone"], [Coffee, "Propose a coffee"]].map(([Icon, t]) => {
                const I = Icon as typeof QrCode;
                return <span key={t as string} className="inline-flex items-center gap-2 rounded-full bg-elevated px-4 py-2.5 text-[14px] font-semibold shadow-sm transition-shadow duration-200 hover:shadow-md"><I size={16} className="text-accent" /> {t as string}</span>;
              })}
            </div>
          </Reveal>
          <Reveal delay={0.1} className="relative flex justify-center pb-10">
            <PhoneFrame src="/images/screens/guests-mobile.png" alt="The guest list with filters" className="!mx-0" />
            <PhoneFrame src="/images/screens/pass-mobile.png" alt="A personal event badge with QR" className="absolute -bottom-2 -right-2 !mx-0 hidden w-[200px] rotate-[6deg] sm:block lg:-right-6" />
          </Reveal>
        </div>
      </section>

      {/* 7. Organizers */}
      <section className="relative mt-28 overflow-hidden bg-[#0a0a0b] text-white sm:mt-36">
        <div className="absolute -left-40 top-1/3 h-[400px] w-[400px] rounded-full bg-accent/10 blur-[100px]" aria-hidden />
        <div className="absolute -right-32 bottom-0 h-[300px] w-[300px] rounded-full bg-gold/8 blur-[80px]" aria-hidden />
        <div className="relative mx-auto max-w-[1240px] px-5 py-28 sm:px-6 sm:py-36">
          <Reveal className="max-w-3xl">
            <p className="eyebrow text-gold">For organizers</p>
            <h2 className="mt-4 text-[40px] font-extrabold leading-[0.96] tracking-[-0.045em] sm:text-[64px]">Create. Print.<br />Watch the room <span className="text-[#ff5a3d]">connect.</span></h2>
            <p className="mt-7 max-w-xl text-[18px] leading-relaxed text-white/60">A shareable invite page, a printable QR poster and a live dashboard.</p>
          </Reveal>
          <Reveal delay={0.15} className="mt-16"><BrowserFrame src="/images/screens/dashboard-desktop.png" alt="The organizer dashboard" className="border-white/10" /></Reveal>
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[["Invite page", "Rich previews on WhatsApp and LinkedIn.", "bg-[#ff5a3d]"], ["Poster & badges", "Print-ready, with a QR for every guest.", "bg-gold"], ["Live dashboard", "Joins, check-ins, goals. CSV export.", "bg-emerald"], ["Introductions", "The best pairs in the room, one tap to intro.", "bg-white"]].map(([t, b, dot], i) => (
              <Reveal key={t} delay={i * 0.06} className="rounded-[24px] bg-white/[0.05] p-7 backdrop-blur-sm transition-colors duration-300 hover:bg-white/[0.08]">
                <span className={`block h-3 w-3 rounded-full ${dot}`} aria-hidden />
                <h3 className="mt-5 text-[18px] font-bold">{t}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-white/55">{b}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. How it works */}
      <section className="mx-auto max-w-[1240px] px-5 py-28 sm:px-6 sm:py-36">
        <Reveal><p className="eyebrow text-accent">How it works</p><h2 className="mt-4 text-[40px] font-extrabold leading-[0.96] tracking-[-0.045em] sm:text-[64px]">Thirty seconds, no app.</h2></Reveal>
        <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[["Scan", "The QR poster at the door.", "bg-accent text-white", "text-white/70"], ["Join", "Google or email.", "bg-gold text-[#121110]", "text-[#121110]/65"], ["See", "Who’s here and what they want.", "bg-emerald text-white", "text-white/70"], ["Meet", "Chat, intros, coffee.", "bg-fg text-bg", "opacity-65"]].map(([t, b, tone, sub], i) => (
            <Reveal key={t} as="li" delay={i * 0.08} className={`flex min-h-[260px] flex-col justify-between rounded-[32px] p-8 transition-transform duration-300 hover:-translate-y-1 ${tone}`}>
              <span className="numeral text-[64px] opacity-40">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="font-display text-[28px] font-extrabold tracking-[-0.04em]">{t}</h3>
                <p className={`mt-1.5 text-[15px] leading-relaxed ${sub}`}>{b}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* 9. Quote */}
      <section className="relative overflow-hidden">
        <Image src="/images/covers/coffee-cup.jpg" alt="" fill sizes="100vw" className="object-cover brightness-[0.85]" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/20" />
        <div className="relative mx-auto max-w-[1240px] px-5 py-32 text-white sm:px-6 sm:py-44">
          <Reveal>
            <blockquote className="max-w-3xl font-display text-[36px] font-extrabold leading-[1] tracking-[-0.045em] sm:text-[64px]">&ldquo;41 meetups before the second round of coffee.&rdquo;</blockquote>
            <div className="mt-9 flex items-center gap-3.5 text-[15px] text-white/75"><Avatar name="Dawit Alemu" src="/images/avatars/dawit.jpg" size={48} /> <span><b className="font-semibold text-white">Dawit Alemu</b> · Organizer, Addis Ababa</span></div>
          </Reveal>
        </div>
      </section>

      {/* 10. Closing */}
      <section className="mx-auto max-w-[1240px] px-5 pb-32 sm:px-6">
        <Reveal className="relative overflow-hidden rounded-[44px] bg-accent px-6 py-20 text-center text-white sm:px-14 sm:py-28">
          <span className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-gold blur-sm" aria-hidden />
          <span className="absolute -bottom-16 -right-8 h-56 w-56 rounded-full bg-emerald blur-sm" aria-hidden />
          <span className="absolute left-1/2 top-10 h-32 w-32 -translate-x-1/2 rounded-full bg-white/10 blur-2xl" aria-hidden />
          <h2 className="relative mx-auto max-w-3xl text-[44px] font-extrabold leading-[0.93] tracking-[-0.05em] sm:text-[84px]">Hosting something?</h2>
          <p className="relative mx-auto mt-6 max-w-lg text-[19px] leading-relaxed text-white/80">Invite page, QR poster and smart intros. Two minutes. Free.</p>
          <div className="relative mt-10 flex flex-wrap justify-center gap-3">
            <Button href={user ? "/events/new" : "/signup?next=/events/new"} size="lg" variant="white">Create an event <ArrowRight size={18} /></Button>
            <Link href="/explore" className="focus-ring inline-flex h-[52px] items-center rounded-full border-[1.5px] border-white/30 px-7 text-[16px] font-semibold text-white transition-colors duration-200 hover:bg-white/10">Explore events</Link>
          </div>
        </Reveal>
      </section>
      <Footer />
    </div>
  );
}

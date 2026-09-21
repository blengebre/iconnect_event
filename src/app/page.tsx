import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { AppNav, Footer } from "@/components/nav/app-nav";
import { EventCard } from "@/components/event/event-card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { upcomingEventsWhere } from "@/lib/events";
import { Reveal } from "@/components/landing/reveal";
import { PhoneFrame, BrowserFrame } from "@/components/landing/frames";
import { ArrowRight, ChevronDown } from "lucide-react";

export default async function LandingPage() {
  const [user, events] = await Promise.all([
    getCurrentUser(),
    db.event.findMany({ where: upcomingEventsWhere(), orderBy: { startsAt: "asc" }, take: 3, include: { _count: { select: { attendances: true } }, attendances: { take: 4, include: { user: { select: { name: true, image: true } } } } } }),
  ]);
  const cta = user ? "/home" : "/signup";

  return (
    <div className="min-h-dvh">
      <AppNav transparent />

      {/* 1. Hero — cinematic, one message, one action */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden">
        <Image src="/images/covers/alx-crowd.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#120d0a] via-[#120d0a]/55 to-[#120d0a]/20" />
        <div className="relative mx-auto w-full max-w-6xl px-5 pb-20 pt-40 sm:px-6 sm:pb-28">
          <p className="animate-fade-up text-[12px] font-semibold uppercase tracking-[0.3em] text-white/70">iConnect Events</p>
          <h1 className="animate-fade-up delay-1 mt-5 max-w-4xl text-[48px] leading-[0.98] text-white sm:text-[88px]">Every guest,<br />connected.</h1>
          <p className="animate-fade-up delay-2 mt-7 max-w-xl text-[18px] leading-relaxed text-white/80 sm:text-[21px]">Scan a QR at the door. See who&apos;s in the room. Meet the right people.</p>
          <div className="animate-fade-up delay-3 mt-10 flex flex-wrap gap-3">
            <Button href={cta} size="lg" variant="white">{user ? "Go to your events" : "Get started"} <ArrowRight size={18} /></Button>
            <Button href="/explore" size="lg" variant="ghost" className="text-white hover:bg-white/10">See upcoming events</Button>
          </div>
        </div>
        <a href="#meet" aria-label="Scroll" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-white/60 sm:block"><ChevronDown size={22} /></a>
      </section>

      {/* 2. Statement */}
      <section id="meet" className="mx-auto max-w-6xl px-5 py-28 sm:px-6 sm:py-40">
        <Reveal>
          <p className="text-[12px] font-semibold uppercase tracking-[0.3em] text-accent">The idea</p>
          <h2 className="mt-5 max-w-4xl text-[34px] leading-[1.08] sm:text-[56px]">Don&apos;t leave without meeting the one person you came for.</h2>
          <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-secondary sm:text-[20px]">Guests say who they are and who they want to meet. We do the introductions.</p>
        </Reveal>
      </section>

      {/* 3. Showcase A — For you */}
      <section className="border-y border-separator bg-elevated">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 sm:px-6 sm:py-32 lg:grid-cols-2">
          <Reveal className="order-2 lg:order-1"><PhoneFrame src="/images/screens/matches-mobile.png" alt="People you should meet, ranked with reasons" /></Reveal>
          <Reveal className="order-1 lg:order-2" delay={0.1}>
            <p className="text-[12px] font-semibold uppercase tracking-[0.3em] text-accent">For guests</p>
            <h2 className="mt-4 text-[34px] leading-[1.08] sm:text-[48px]">Know who to meet.</h2>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-secondary">A ranked shortlist of the room, each with a reason and a one-tap opener.</p>
            <ul className="mt-8 space-y-4">
              {[["Explainable", "Every match says why."], ["Deterministic", "Same room, same ranking."], ["Private", "Only guests see the guest list."]].map(([t, b]) => (
                <li key={t} className="grid grid-cols-[120px_1fr] gap-4 border-t border-separator pt-4 text-[15px]"><span className="font-semibold">{t}</span><span className="text-secondary">{b}</span></li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 4. Showcase B — Guest list & pass */}
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 sm:px-6 sm:py-32 lg:grid-cols-2">
        <Reveal>
          <p className="text-[12px] font-semibold uppercase tracking-[0.3em] text-accent">In the room</p>
          <h2 className="mt-4 text-[34px] leading-[1.08] sm:text-[48px]">A guest list that works.</h2>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-secondary">Filter by hiring, open to work, raising or investing. Message anyone. Propose a coffee.</p>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-secondary">Every guest gets a QR badge. Scan at the door, no clipboard.</p>
        </Reveal>
        <Reveal delay={0.1} className="relative flex justify-center">
          <PhoneFrame src="/images/screens/guests-mobile.png" alt="The guest list with filters" className="!mx-0" />
          <PhoneFrame src="/images/screens/pass-mobile.png" alt="A personal event badge with QR" className="absolute -bottom-10 -right-2 !mx-0 hidden w-[200px] rotate-[6deg] sm:block lg:-right-6" />
        </Reveal>
      </section>

      {/* 5. Organizer */}
      <section className="bg-fg text-bg">
        <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-32">
          <Reveal className="max-w-3xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.3em] text-accent">For organizers</p>
            <h2 className="mt-4 text-[34px] leading-[1.08] sm:text-[48px]">Create. Print. Watch the room connect.</h2>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-bg/70">A shareable invite page, a printable QR poster and a live dashboard.</p>
          </Reveal>
          <Reveal delay={0.15} className="mt-14"><BrowserFrame src="/images/screens/dashboard-desktop.png" alt="The organizer dashboard" /></Reveal>
          <div className="mt-14 grid gap-8 border-t border-bg/15 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {[["Invite page", "Rich previews on WhatsApp and LinkedIn."], ["Poster & badges", "Print-ready, with a QR for every guest."], ["Live dashboard", "Joins, check-ins, goals. CSV export."], ["Introductions", "The best pairs in the room, one tap to intro."]].map(([t, b], i) => (
              <Reveal key={t} delay={i * 0.06}><h3 className="text-[16px] font-semibold">{t}</h3><p className="mt-2 text-[14px] leading-relaxed text-bg/65">{b}</p></Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. How it works */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-32">
        <Reveal><p className="text-[12px] font-semibold uppercase tracking-[0.3em] text-accent">How it works</p><h2 className="mt-4 text-[34px] leading-[1.08] sm:text-[48px]">Thirty seconds, no app.</h2></Reveal>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-separator bg-separator sm:grid-cols-2 lg:grid-cols-4">
          {[["Scan", "The QR poster at the door."], ["Join", "Google, LinkedIn or email."], ["See", "Who’s here and what they want."], ["Meet", "Chat, intros, coffee."]].map(([t, b], i) => (
            <Reveal key={t} as="li" delay={i * 0.08} className="bg-bg p-7">
              <span className="numeral text-[44px] text-accent">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-4 text-[20px] font-semibold">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-secondary">{b}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* 7. Quote */}
      <section className="relative overflow-hidden">
        <Image src="/images/covers/coffee-ceremony.jpg" alt="" fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[#120d0a]/70" />
        <div className="relative mx-auto max-w-6xl px-5 py-28 text-white sm:px-6 sm:py-40">
          <Reveal>
            <blockquote className="max-w-3xl font-display text-[28px] leading-[1.2] sm:text-[44px]">&ldquo;41 meetups before the second round of coffee.&rdquo;</blockquote>
            <div className="mt-8 flex items-center gap-3 text-[14px] text-white/80"><Avatar name="Dawit Alemu" src="/images/avatars/dawit.jpg" size={40} ring /> Dawit Alemu, organizer · Addis Ababa</div>
          </Reveal>
        </div>
      </section>

      {/* 8. Upcoming */}
      {events.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6 sm:py-32">
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4"><div><p className="text-[12px] font-semibold uppercase tracking-[0.3em] text-accent">Happening soon</p><h2 className="mt-4 text-[34px] leading-[1.08] sm:text-[44px]">Find your people.</h2></div><Link href="/explore" className="inline-flex items-center gap-1 text-[15px] font-medium text-accent hover:underline">All events <ArrowRight size={16} /></Link></Reveal>
          <div className="grid gap-4 md:grid-cols-3">{events.map((e, i) => <Reveal key={e.id} delay={i * 0.08}><EventCard event={e} /></Reveal>)}</div>
        </section>
      )}

      {/* 9. Closing */}
      <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-6">
        <Reveal className="rounded-3xl border border-separator bg-elevated px-6 py-16 text-center sm:px-14 sm:py-24">
          <h2 className="mx-auto max-w-2xl text-[34px] leading-[1.08] sm:text-[52px]">Hosting something?</h2>
          <p className="mx-auto mt-5 max-w-lg text-[17px] text-secondary">Two minutes. Free.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3"><Button href={user ? "/events/new" : "/signup?next=/events/new"} size="lg">Create an event</Button><Button href="/explore" size="lg" variant="outline">Explore events</Button></div>
        </Reveal>
      </section>
      <Footer />
    </div>
  );
}

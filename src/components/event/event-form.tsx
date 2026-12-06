"use client";
import Image from "next/image";
import { useActionState, useRef, useState } from "react";
import { createEvent, updateEvent, type ActionState } from "@/actions/events";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { TagInput } from "@/components/ui/tag-input";
import { CATEGORIES, CITIES, parseJoinQuestions } from "@/lib/constants";
import { JoinQuestionsEditor } from "@/components/event/join-questions-editor";
import { cn, parseList } from "@/lib/utils";
import { Check, Upload } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";

export const COVER_LIBRARY = [
  "addis-skyline-night", "addis-lights", "addis-square", "meskel-square", "unity-park", "entoto-view", "entoto-church", "coffee-ceremony", "coffee-jebena",
  "injera", "hawassa-sunset", "hawassa-boats", "lalibela", "lalibela-cross", "bahirdar-lake", "timket", "sheraton-lobby", "sheraton-garden", "ethiopian-airlines",
  "women-in-tech", "two-women-laptop", "laptops-group", "workshop", "workshop-crowd", "presentation", "conference", "hall", "stage-lights", "concert",
  "party-lights", "toast", "cheers", "bar-mingle", "high-five", "crowd-top", "wireframes", "sticky-notes", "office", "picnic", "friends-outside",
  "coffee-cup", "coffee-beans", "dinner-table", "food-flatlay", "mountains", "city-dusk",
].map((n) => `/images/covers/${n}.jpg`);

type EventData = {
  id?: string; title: string; tagline?: string | null; description: string; category: string; coverImage: string; venue: string; address?: string | null; city: string;
  mapUrl?: string | null; startsAt: Date; endsAt: Date; capacity?: number | null; tags: string; isPublished: boolean; questions?: string;
};

function toLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventForm({ event }: { event?: EventData }) {
  const bound = event?.id ? updateEvent.bind(null, event.id) : createEvent;
  const [state, action, pending] = useActionState(bound, {} as ActionState);
  const [cover, setCover] = useState(() => event?.coverImage ?? "/images/covers/party-lights.jpg");
  const [upload, setUpload] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>(parseList(event?.tags));
  const [category, setCategory] = useState(event?.category ?? "tech");
  const [published, setPublished] = useState(event?.isPublished ?? true);
  const fileRef = useRef<HTMLInputElement>(null);
  const [defaults] = useState(() => { const s = event?.startsAt ?? new Date(Date.now() + 7 * 864e5); return { s, e: event?.endsAt ?? new Date(s.getTime() + 3 * 3600e3) }; });
  const defaultStart = defaults.s, defaultEnd = defaults.e;

  return (
    <form action={action} className="space-y-10">
      <input type="hidden" name="coverChoice" value={upload ? "" : cover} />
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="isPublished" value={String(published)} />

      <section className="space-y-5">
        <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">The basics</h2>
        <Field label="Event title"><input name="title" defaultValue={event?.title} required maxLength={90} className="input text-[18px] font-medium" placeholder="Addis Founders Breakfast" /></Field>
        <Field label="Tagline" hint="One line under the title on the invite." optional><input name="tagline" defaultValue={event?.tagline ?? ""} maxLength={140} className="input" placeholder="Coffee, croissants and 40 people building things in Addis" /></Field>
        <Field label="Category">
          <div className="flex flex-wrap gap-2">{CATEGORIES.map((c) => <button type="button" key={c.id} onClick={() => setCategory(c.id)} className={cn("rounded-full border px-3.5 py-2 text-[14px] font-medium transition", category === c.id ? "border-accent bg-accent-tint text-accent" : "border-separator-strong bg-elevated hover:bg-sunken")}><CategoryIcon id={c.id} size={14} className="mr-1.5 inline" />{c.label}</button>)}</div>
        </Field>
        <Field label="Description" hint="What happens, who it's for, what to bring."><textarea name="description" defaultValue={event?.description} required minLength={20} maxLength={4000} rows={6} className="input" placeholder="We bring together early-stage founders every month…" /></Field>
        <Field label="Tags" optional><TagInput name="tags" value={tags} onChange={setTags} placeholder="fintech, founders, coffee" max={8} /></Field>
      </section>

      <section className="space-y-5">
        <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">Cover image</h2>
        <div className="relative aspect-[16/8] overflow-hidden rounded-3xl bg-sunken">
          <Image src={upload ?? cover} alt="" fill sizes="800px" className="object-cover" unoptimized={Boolean(upload)} />
          <button type="button" onClick={() => fileRef.current?.click()} className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-2 text-[13px] font-medium text-black shadow-md hover:bg-white"><Upload size={14} /> Upload your own</button>
          <input ref={fileRef} type="file" name="cover" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setUpload(URL.createObjectURL(f)); }} />
        </div>
        <div className="scroll-thin grid max-h-64 grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
          {COVER_LIBRARY.map((src) => (
            <button type="button" key={src} onClick={() => { setCover(src); setUpload(null); if (fileRef.current) fileRef.current.value = ""; }} className={cn("relative aspect-[16/10] overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-bg transition", cover === src && !upload ? "ring-accent" : "ring-transparent hover:ring-separator-strong")}>
              <Image src={src} alt="" fill sizes="160px" className="object-cover" />
              {cover === src && !upload && <span className="absolute right-1 top-1 rounded-full bg-accent p-0.5 text-accent-fg"><Check size={12} strokeWidth={3} /></span>}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">When & where</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts"><input type="datetime-local" name="startsAt" defaultValue={toLocal(defaultStart)} required className="input" /></Field>
          <Field label="Ends"><input type="datetime-local" name="endsAt" defaultValue={toLocal(defaultEnd)} required className="input" /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Venue"><input name="venue" defaultValue={event?.venue} required className="input" placeholder="Sheraton Addis, Lalibela Ballroom" /></Field>
          <Field label="City"><input name="city" list="cities" defaultValue={event?.city ?? "Addis Ababa"} required className="input" /><datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Address" optional><input name="address" defaultValue={event?.address ?? ""} className="input" placeholder="Taitu Street, Kirkos" /></Field>
          <Field label="Map link" optional><input name="mapUrl" defaultValue={event?.mapUrl ?? ""} className="input" placeholder="https://maps.app.goo.gl/…" /></Field>
        </div>
        <Field label="Capacity" hint="Leave empty for unlimited." optional><input type="number" name="capacity" min={1} defaultValue={event?.capacity ?? ""} className="input max-w-[200px]" placeholder="120" /></Field>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">Questions for guests</h2>
          <p className="mt-1 text-[14px] text-secondary">Every guest already tells us what they&apos;re seeking, offering and what success looks like. Add up to {5} questions of your own — answers show in your dashboard and CSV export.</p>
        </div>
        <JoinQuestionsEditor initial={parseJoinQuestions(event?.questions)} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">Visibility</h2>
        <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-separator-strong bg-elevated p-4">
          <span><span className="block text-[15px] font-medium">Listed on Explore</span><span className="block text-[13px] text-secondary">Off = only people with the link or QR can find it.</span></span>
          <button type="button" role="switch" aria-checked={published} onClick={() => setPublished((p) => !p)} className={cn("relative h-7 w-12 rounded-full transition", published ? "bg-accent" : "bg-separator-strong")}><span className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition", published ? "left-[22px]" : "left-0.5")} /></button>
        </label>
      </section>

      {state.error && <p className="text-[14px] text-red">{state.error}</p>}
      <div className="sticky bottom-20 z-10 flex justify-end md:bottom-4"><Button type="submit" size="lg" loading={pending} className="shadow-lg">{event?.id ? "Save changes" : "Create event"}</Button></div>
    </form>
  );
}

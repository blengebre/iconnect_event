"use client";
import { useActionState, useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import { saveProfile, type ProfileState } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { ChipGroup, RadioCards } from "@/components/ui/chips";
import { TagInput } from "@/components/ui/tag-input";
import { Avatar } from "@/components/ui/avatar";
import { CITIES, INDUSTRIES, INTERESTS, LOOKING_FOR, ROLES, STATUSES, parseSO } from "@/lib/constants";
import { SeekOfferEditor } from "@/components/so/seek-offer-editor";
import { parseList, cn } from "@/lib/utils";
import { Briefcase, Camera, Handshake, Sparkles, TrendingUp, Wallet, ArrowRight, ArrowLeft, Check } from "lucide-react";

const statusIcons: Record<string, React.ReactNode> = {
  NETWORKING: <Handshake size={18} />, HIRING: <Briefcase size={18} />, OPEN_TO_WORK: <Sparkles size={18} />, RAISING: <TrendingUp size={18} />, INVESTING: <Wallet size={18} />,
};

export type ProfileUser = {
  name: string; image?: string | null; headline?: string | null; title?: string | null; company?: string | null; city?: string | null;
  industry?: string | null; bio?: string | null; status: string; interests: string; skills: string; roles: string; lookingFor: string; seeking?: string; offering?: string;
  linkedin?: string | null; website?: string | null; twitter?: string | null; phone?: string | null;
};

const STEPS = [
  { id: "about", title: "Tell us about you", sub: "This is what people see when you join an event." },
  { id: "work", title: "What do you do?", sub: "Pick what fits. It helps us introduce you to the right people." },
  { id: "looking", title: "What are you seeking and offering?", sub: "Be specific — this is how good introductions happen." },
];

export function ProfileForm({ user, mode, next }: { user: ProfileUser; mode: "onboarding" | "edit"; next?: string }) {
  const [state, action, pending] = useActionState(saveProfile, {} as ProfileState);
  const [step, setStep] = useState(0);
  const [preview, setPreview] = useState<string | null>(user.image ?? null);
  const [name, setName] = useState(user.name);
  const [status, setStatus] = useState(user.status || "NETWORKING");
  const [roles, setRoles] = useState<string[]>(parseList(user.roles));
  const [skills, setSkills] = useState<string[]>(parseList(user.skills));
  const [interests, setInterests] = useState<string[]>(parseList(user.interests));
  const [lookingFor, setLookingFor] = useState<string[]>(parseList(user.lookingFor));
  const [so, setSo] = useState(() => ({ seeking: parseSO(user.seeking), offering: parseSO(user.offering) }));
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => { if (state.ok) toast.success("Profile saved"); if (state.error) toast.error(state.error); }, [state]);

  const isOnboarding = mode === "onboarding";
  const show = (id: string) => !isOnboarding || STEPS[step].id === id;

  function nextStep() {
    if (step === 0 && name.trim().length < 2) { toast.error("Please enter your name"); return; }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <form ref={formRef} action={action} className="space-y-8">
      {next && <input type="hidden" name="next" value={next} />}
      {isOnboarding && (
        <div>
          <div className="mb-6 flex gap-1.5">
            {STEPS.map((s, i) => <span key={s.id} className={cn("h-1 flex-1 rounded-full transition-colors", i <= step ? "bg-accent" : "bg-separator-strong")} />)}
          </div>
          <h1 className="font-display text-[36px] font-extrabold tracking-[-0.04em]">{STEPS[step].title}</h1>
          <p className="mt-1 text-[15px] text-secondary">{STEPS[step].sub}</p>
        </div>
      )}

      {/* Step 1: about */}
      <section className={cn("space-y-5", !show("about") && "hidden")}>
        {!isOnboarding && <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">About you</h2>}
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => fileRef.current?.click()} className="group relative rounded-full" aria-label="Change photo">
            <Avatar name={name || "You"} src={preview} size={84} />
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition group-hover:opacity-100"><Camera size={22} /></span>
          </button>
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>{preview ? "Change photo" : "Add a photo"}</Button>
            <p className="mt-1.5 text-[12px] text-tertiary">People with photos get 3× more replies.</p>
          </div>
          <input ref={fileRef} type="file" name="image" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f)); }} />
        </div>
        <Field label="Full name"><input name="name" value={name} onChange={(e) => setName(e.target.value)} required className="input" placeholder="Your name" /></Field>
        <Field label="Headline" hint="One line that says what you're about." optional><input name="headline" defaultValue={user.headline ?? ""} className="input" placeholder="Building payments for East Africa" maxLength={120} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" optional><input name="title" defaultValue={user.title ?? ""} className="input" placeholder="Product Designer" /></Field>
          <Field label="Company" optional><input name="company" defaultValue={user.company ?? ""} className="input" placeholder="Where you work" /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City" optional>
            <input name="city" list="cities" defaultValue={user.city ?? ""} className="input" placeholder="Addis Ababa" />
            <datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Industry" optional>
            <select name="industry" defaultValue={user.industry ?? ""} className="input">
              <option value="">Choose…</option>
              {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </Field>
        </div>
      </section>

      {/* Step 2: work */}
      <section className={cn("space-y-6", !show("work") && "hidden")}>
        {!isOnboarding && <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">What you do</h2>}
        <Field label="I am a…" hint="Pick up to 4."><ChipGroup name="roles" options={ROLES} value={roles} onChange={setRoles} max={4} /></Field>
        <Field label="Skills" hint="Press Enter after each one." optional><TagInput name="skills" value={skills} onChange={setSkills} placeholder="React, fundraising, Amharic copywriting…" /></Field>
        <Field label="Interests" hint="Shared interests are the easiest way to start a conversation."><ChipGroup name="interests" options={INTERESTS} value={interests} onChange={setInterests} max={10} /></Field>
      </section>

      {/* Step 3: looking for */}
      <section className={cn("space-y-6", !show("looking") && "hidden")}>
        {!isOnboarding && <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">Seeking &amp; offering</h2>}
        <div>
          <SeekOfferEditor seeking={so.seeking} offering={so.offering} onChange={setSo} />
          <p className="mt-2 text-[13px] text-tertiary">We match what you seek with what others offer — the more specific, the better the intros. You can tweak these for each event.</p>
        </div>
        <Field label="Right now I'm…">
          <RadioCards name="status" value={status} onChange={setStatus} columns={2} options={STATUSES.map((s) => ({ id: s.id, label: s.label, hint: s.hint, icon: statusIcons[s.id] }))} />
        </Field>
        <Field label="I'd love to meet…" hint="We'll surface people who match this at every event you join.">
          <ChipGroup name="lookingFor" options={LOOKING_FOR.map((l) => ({ id: l.id, label: l.label }))} value={lookingFor} onChange={setLookingFor} max={5} />
        </Field>
        <Field label="A bit more about you" hint="What are you working on? What could someone help you with?" optional>
          <textarea name="bio" defaultValue={user.bio ?? ""} className="input" maxLength={600} placeholder="I run a design studio in Bole. Building a mobile banking app." />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="LinkedIn" optional><input name="linkedin" defaultValue={user.linkedin ?? ""} className="input" placeholder="linkedin.com/in/you" /></Field>
          <Field label="Website" optional><input name="website" defaultValue={user.website ?? ""} className="input" placeholder="yoursite.com" /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="X / Twitter" optional><input name="twitter" defaultValue={user.twitter ?? ""} className="input" placeholder="@handle" /></Field>
          <Field label="Phone" hint="Only shared with people you connect with." optional><input name="phone" defaultValue={user.phone ?? ""} className="input" placeholder="+251 9…" /></Field>
        </div>
      </section>

      {state.error && <p className="text-[14px] text-red">{state.error}</p>}

      {isOnboarding ? (
        <div className="flex items-center justify-between gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} className={cn(step === 0 && "invisible")}><ArrowLeft size={16} /> Back</Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" size="lg" onClick={nextStep}>Continue <ArrowRight size={16} /></Button>
          ) : (
            <Button type="submit" size="lg" loading={pending}><Check size={16} /> Finish</Button>
          )}
        </div>
      ) : (
        <div className="sticky bottom-20 z-10 flex justify-end md:bottom-4">
          <Button type="submit" size="lg" loading={pending} className="shadow-lg">Save changes</Button>
        </div>
      )}
    </form>
  );
}

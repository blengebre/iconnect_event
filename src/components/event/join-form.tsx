"use client";
import { useActionState, useState } from "react";
import { joinEvent, type ActionState } from "@/actions/events";
import { ChipGroup } from "@/components/ui/chips";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { EVENT_GOALS } from "@/lib/constants";
import { ArrowRight } from "lucide-react";

export function JoinForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(joinEvent, {} as ActionState);
  const [goals, setGoals] = useState<string[]>([]);
  return (
    <form action={action} className="mt-6 space-y-5">
      <input type="hidden" name="slug" value={slug} />
      <Field label="What brings you here?" hint="Pick as many as you like.">
        <ChipGroup name="goals" options={EVENT_GOALS} value={goals} onChange={setGoals} />
      </Field>
      <Field label="Anything specific?" hint="Shown on your card so people know how to help." optional>
        <input name="intent" className="input" maxLength={240} placeholder="Looking for a technical co-founder for a logistics startup" />
      </Field>
      {state.error && <p className="text-[14px] text-red">{state.error}</p>}
      <Button type="submit" size="lg" className="w-full" loading={pending}>Join event <ArrowRight size={16} /></Button>
      <p className="text-center text-[12px] text-tertiary">Guests see your name, photo and what you&apos;re looking for.</p>
    </form>
  );
}

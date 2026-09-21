"use client";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { changePassword, type AuthState } from "@/actions/auth";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState(changePassword, {} as AuthState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) { toast.success(state.notice ?? "Saved"); ref.current?.reset(); } }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-4">
      {hasPassword && <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" className="input" /></Field>}
      <Field label={hasPassword ? "New password" : "Password"} hint="At least 8 characters"><input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" /></Field>
      {state.error && <p className="text-[14px] text-red">{state.error}</p>}
      <Button type="submit" variant="secondary" loading={pending}>{hasPassword ? "Change password" : "Set a password"}</Button>
    </form>
  );
}

"use client";
import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { login, requestPasswordReset, resendCode, resetPassword, startSignup, verifySignup, type AuthState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Divider } from "@/components/ui/misc";
import { Mail, KeyRound } from "lucide-react";

function ProviderButtons({ next }: { next: string }) {
  const cls = "focus-ring flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-separator-strong bg-elevated text-[15px] font-medium transition hover:bg-sunken active:scale-[0.98]";
  return (
    <div className="grid gap-2.5">
      <a href={`/api/auth/google?next=${encodeURIComponent(next)}`} className={cls}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.6 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 2.9-2.2 5.4-4.7 7.1l7.4 5.7c4.3-4 7.1-9.9 7.1-17.3z"/><path fill="#FBBC05" d="M10.4 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.1.8-4.6l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
        Continue with Google
      </a>
      <a href={`/api/auth/linkedin?next=${encodeURIComponent(next)}`} className={cls}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="#0A66C2" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>
        Continue with LinkedIn
      </a>
    </div>
  );
}

function DevCode({ code }: { code?: string }) {
  if (!code) return null;
  return (
    <div className="mt-4 rounded-xl border border-yellow/30 bg-yellow-tint p-3 text-[13px] text-yellow">
      <span className="font-semibold">Dev mode:</span> email isn&apos;t configured, so here&apos;s your code: <span className="font-mono text-base font-bold tracking-widest">{code}</span>
    </div>
  );
}

function CodeStep({ state, next }: { state: AuthState; next: string }) {
  const [verifyState, verifyAction, verifying] = useActionState(verifySignup, state);
  const [resendState, resendAction, resending] = useActionState(resendCode, state);
  const s = { ...state, ...resendState, ...verifyState };
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  return (
    <div className="animate-fade-up">
      <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-tint text-accent"><Mail size={22} /></div>
      <h1 className="text-[30px]">Check your email</h1>
      <p className="mt-2 text-[15px] text-secondary">We sent a 6-digit code to <span className="font-medium text-fg">{s.email}</span>.</p>
      <DevCode code={s.devCode} />
      <form action={verifyAction} className="mt-6 space-y-4">
        <input type="hidden" name="email" value={s.email} />
        <input type="hidden" name="next" value={next} />
        <Field error={verifyState.error}>
          <input ref={inputRef} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required placeholder="••••••" className="input text-center font-mono text-[28px] tracking-[0.5em]" />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={verifying}>Verify and continue</Button>
      </form>
      <form action={resendAction} className="mt-4 text-center text-[14px] text-secondary">
        <input type="hidden" name="email" value={s.email} />
        <input type="hidden" name="purpose" value="signup" />
        Didn&apos;t get it? <button type="submit" disabled={resending} className="font-medium text-accent hover:underline">{resending ? "Sending…" : "Send again"}</button>
        {resendState.notice && <span className="ml-2 text-green">{resendState.notice}</span>}
      </form>
    </div>
  );
}

export function SignupForm({ next, providerError }: { next: string; providerError?: string }) {
  const [state, action, pending] = useActionState(startSignup, { step: "details" } as AuthState);
  if (state.step === "code") return <CodeStep state={state} next={next} />;
  return (
    <div className="animate-fade-up">
      <h1 className="text-[30px]">Create your account</h1>
      <p className="mt-2 text-[15px] text-secondary">One profile, every event.</p>
      <div className="mt-6"><ProviderButtons next={next} />{providerError && <p className="mt-2 text-[13px] text-red">{providerError}</p>}</div>
      <Divider label="or with email" className="my-5" />
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Full name"><input name="name" required autoComplete="name" className="input" placeholder="Abebe Bikila" /></Field>
        <Field label="Email"><input name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" /></Field>
        <Field label="Password" hint="At least 8 characters"><input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" placeholder="••••••••" /></Field>
        {state.error && <p className="text-[14px] text-red">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={pending}>Continue</Button>
      </form>
      <p className="mt-6 text-center text-[14px] text-secondary">Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-accent hover:underline">Log in</Link></p>
    </div>
  );
}

export function LoginForm({ next, providerError }: { next: string; providerError?: string }) {
  const [state, action, pending] = useActionState(login, { step: "details" } as AuthState);
  if (state.step === "code") return <CodeStep state={state} next={next} />;
  return (
    <div className="animate-fade-up">
      <h1 className="text-[30px]">Welcome back</h1>
      <p className="mt-2 text-[15px] text-secondary">Log in to see who&apos;s at your events.</p>
      <div className="mt-6"><ProviderButtons next={next} />{providerError && <p className="mt-2 text-[13px] text-red">{providerError}</p>}</div>
      <Divider label="or with email" className="my-5" />
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Email"><input name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" /></Field>
        <Field label="Password"><input name="password" type="password" required autoComplete="current-password" className="input" placeholder="••••••••" /></Field>
        <div className="flex items-center justify-between">
          {state.error ? <p className="text-[14px] text-red">{state.error}</p> : <span />}
          <Link href="/forgot-password" className="text-[13px] font-medium text-secondary hover:text-fg">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={pending}>Log in</Button>
      </form>
      <p className="mt-6 text-center text-[14px] text-secondary">New here? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-medium text-accent hover:underline">Create an account</Link></p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, { step: "details" } as AuthState);
  const [resetState, resetAction, resetting] = useActionState(resetPassword, {} as AuthState);
  const [resendState, resendAction, resending] = useActionState(resendCode, {} as AuthState);
  if (state.step === "code") {
    const s = { ...state, ...resendState };
    return (
      <div className="animate-fade-up">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-tint text-accent"><KeyRound size={22} /></div>
        <h1 className="text-[30px]">Choose a new password</h1>
        <p className="mt-2 text-[15px] text-secondary">If an account exists for <span className="font-medium text-fg">{s.email}</span>, we&apos;ve emailed it a 6-digit code.</p>
        <DevCode code={s.devCode} />
        <form action={resetAction} className="mt-6 space-y-4">
          <input type="hidden" name="email" value={s.email} />
          <Field label="Code"><input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required placeholder="••••••" className="input text-center font-mono text-[24px] tracking-[0.5em]" /></Field>
          <Field label="New password" hint="At least 8 characters"><input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" placeholder="••••••••" /></Field>
          {resetState.error && <p className="text-[14px] text-red">{resetState.error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={resetting}>Reset password</Button>
        </form>
        <form action={resendAction} className="mt-4 text-center text-[14px] text-secondary">
          <input type="hidden" name="email" value={s.email} />
          <input type="hidden" name="purpose" value="reset" />
          Didn&apos;t get it? <button type="submit" disabled={resending} className="font-medium text-accent hover:underline">{resending ? "Sending…" : "Send again"}</button>
        </form>
      </div>
    );
  }
  return (
    <div className="animate-fade-up">
      <h1 className="text-[30px]">Forgot your password?</h1>
      <p className="mt-2 text-[15px] text-secondary">Enter your email and we&apos;ll send a code to reset it.</p>
      <form action={action} className="mt-6 space-y-4">
        <Field label="Email"><input name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" /></Field>
        {state.error && <p className="text-[14px] text-red">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={pending}>Send reset code</Button>
      </form>
      <p className="mt-6 text-center text-[14px] text-secondary"><Link href="/login" className="font-medium text-accent hover:underline">Back to log in</Link></p>
    </div>
  );
}

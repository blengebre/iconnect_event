import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { LoginForm } from "@/components/auth-form";
import { providerErrorMessage } from "@/lib/auth-errors";

export const metadata = { title: "Log in" };


export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const user = await getCurrentUser();
  if (user) redirect(user.onboarded ? next : `/onboarding?next=${encodeURIComponent(next)}`);
  return <LoginForm next={next} providerError={providerErrorMessage(sp.error)} />;
}

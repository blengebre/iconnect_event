import { Button } from "@/components/ui/button";
import { Logo } from "@/components/nav/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo />
      <h1 className="mt-8 font-display text-[40px] font-extrabold tracking-[-0.04em]">This page doesn&apos;t exist</h1>
      <p className="mt-2 max-w-sm text-[15px] text-secondary">Check the QR poster or ask the organizer for a new link.</p>
      <div className="mt-6 flex gap-2"><Button href="/explore">Explore events</Button><Button href="/" variant="secondary">Home</Button></div>
    </div>
  );
}

import Image from "next/image";
import { Logo } from "@/components/nav/logo";
import { ThemeToggle } from "@/components/theme";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center justify-between"><Logo /><ThemeToggle /></div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <Image src="/images/covers/toast.jpg" alt="" fill priority className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="text-[28px] font-semibold leading-tight tracking-tight">&ldquo;I met my co-founder here.&rdquo;</p>
          <p className="mt-3 text-[14px] text-white/80">Hanna T. · Founder, Addis Ababa</p>
        </div>
      </div>
    </div>
  );
}

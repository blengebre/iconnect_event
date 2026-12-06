"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

/** Shows a one-time toast driven by ?joined=1 / ?created=1 / ?saved=1 and cleans the URL. */
export function FlashToast() {
  const sp = useSearchParams();
  const router = useRouter();
  useEffect(() => {
    const msgs: Record<string, string> = { joined: "You're in! Say hello to a few people.", created: "Event created — share the invite link.", saved: "Event saved.", checkedin: "Checked in. Welcome!", reset: "Password updated. You\u2019re signed in." };
    for (const [k, v] of Object.entries(msgs)) {
      if (sp.get(k)) {
        toast.success(k === "joined" && sp.get(k) === "updated" ? "Your answers are updated." : v);
        const url = new URL(window.location.href);
        url.searchParams.delete(k);
        router.replace(url.pathname + (url.search || ""), { scroll: false });
        break;
      }
    }
  }, [sp, router]);
  return null;
}

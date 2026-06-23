"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, LoaderCircle, LogOut, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";

import { useToast } from "@/components/layout/toast-provider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AccountMenu() {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signOut();

    setPending(false);

    if (error) {
      toast({ title: "Sign out failed", description: error.message, variant: "error" });
      return;
    }

    toast({ title: "Signed out", description: "You have been signed out.", variant: "success" });
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <div className="relative flex justify-end">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-2xl border border-white/70 bg-white/90 px-4 py-2 text-sm font-semibold text-foreground shadow-panel backdrop-blur transition hover:bg-white"
      >
        <UserRound className="h-4 w-4" />
        Account
        <ChevronDown className="h-4 w-4" />
      </button>

      {open ? (
        <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-white/70 bg-white p-2 shadow-panel">
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-secondary"
          >
            <UserRound className="h-4 w-4" />
            Account settings
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={pending}
            className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            {pending ? "Signing out..." : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

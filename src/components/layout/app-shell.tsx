import Link from "next/link";

import { MobileNav } from "@/components/layout/mobile-nav";
import { AccountMenu } from "@/features/auth/components/account-menu";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#eaf3ff_0,#f7f8fb_42%,#ffffff_100%)] pb-24 text-foreground xl:pb-0">
      <MobileNav />
      <main className="w-full px-4 py-5 sm:px-6 lg:px-8 xl:py-8">
        <div className="app-shell-safe mx-auto w-full max-w-[1600px] space-y-5">
          <header className="flex items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-2xl px-2 py-1 transition hover:bg-white/70"
              aria-label="Go to dashboard"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary text-sm font-bold text-primary-foreground shadow-sm">
                AI
              </div>
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold">AI Physique Coach</p>
                <p className="text-xs text-muted-foreground">Dashboard</p>
              </div>
            </Link>

            <AccountMenu />
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}

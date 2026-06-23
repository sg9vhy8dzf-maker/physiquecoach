"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { bottomNavigation, secondaryNavigation } from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/features/auth/components/sign-out-button";

export function MobileNav() {
  const pathname = usePathname();
  const [optimisticPath, setOptimisticPath] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const activePath = optimisticPath ?? pathname;

  useEffect(() => {
    setOptimisticPath(null);
  }, [pathname]);

  function handleNavigate(href: string) {
    startTransition(() => {
      setOptimisticPath(href);
    });
  }

  function isActiveHref(href: string) {
    return activePath === href || activePath.startsWith(`${href}/`);
  }

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/60 bg-white/90 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur xl:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 gap-2">
          {bottomNavigation.map((item) => {
            const isActive = isActiveHref(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                onClick={() => handleNavigate(item.href)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-medium transition-colors",
                  isActive ? "bg-primary/15 text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <aside className="sticky top-6 hidden h-fit w-72 shrink-0 space-y-3 xl:block">
        <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-4 shadow-panel backdrop-blur">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">AI Physique Coach</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Evidence-based physique tracking with guardrails, trends, and weekly check-ins.
            </p>
          </div>

          <div className="space-y-2">
            {bottomNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = isActiveHref(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  onClick={() => handleNavigate(item.href)}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-colors",
                    isActive ? "bg-primary text-primary-foreground" : "hover:bg-secondary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="mt-4 border-t border-border pt-4">
            {secondaryNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = isActiveHref(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  onClick={() => handleNavigate(item.href)}
                  className={cn(
                    "mt-2 flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-colors",
                    isActive ? "bg-secondary text-secondary-foreground" : "hover:bg-secondary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="mt-4 border-t border-border pt-4">
            <SignOutButton />
          </div>
        </div>
      </aside>
    </>
  );
}

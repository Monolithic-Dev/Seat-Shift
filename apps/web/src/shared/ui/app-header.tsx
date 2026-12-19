import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

import { ThemeToggle } from "@/features/theme/theme-toggle";

import { Logo } from "./logo";

/** The header for pages that need sign-in. */
export function AppHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3">
        <Logo />
        <nav aria-label="Main" className="flex flex-1 gap-1 text-sm font-medium">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-ink/8"
          >
            Dashboard
          </Link>
          <Link
            href="/events"
            className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-ink/8"
          >
            Events
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="grid size-8 place-items-center">
            <Suspense>
              <UserButton />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}

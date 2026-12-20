import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

import { ThemeToggle } from "@/features/theme/theme-toggle";

import { Logo } from "./logo";
import { PageTitle } from "./page-title";

/** The header for pages that need sign-in. */
export function AppHeader() {
  return (
    <header className="border-b border-line">
      <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3">
        <Logo />
        <nav aria-label="Main" className="flex gap-1 text-sm font-medium">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-ink/8"
          >
            Dashboard
          </Link>
        </nav>
        <div className="order-last flex w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
          <PageTitle />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
            <div className="grid size-8 place-items-center">
              <Suspense>
                <UserButton />
              </Suspense>
            </div>
          ) : (
            <Link
              href="/sign-in"
              className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium hover:bg-ink/8"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

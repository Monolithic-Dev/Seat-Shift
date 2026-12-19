import type { ReactNode } from "react";

import { ThemeToggle } from "@/features/theme/theme-toggle";

import { Logo } from "./logo";

/** The page around Clerk's sign-in and sign-up forms. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="grid min-h-128 flex-1 place-items-center px-4 pb-16">
        {children}
      </main>
    </>
  );
}

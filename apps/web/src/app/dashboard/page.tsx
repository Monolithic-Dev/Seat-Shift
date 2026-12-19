import { auth, currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AppHeader } from "@/shared/ui/app-header";
import { SECONDARY_BUTTON } from "@/shared/ui/button-styles";

export const metadata: Metadata = { title: "Dashboard · SeatShift" };

export default function DashboardPage() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-16">
        <Suspense fallback={<p className="text-muted">Loading your dashboard…</p>}>
          <Welcome />
        </Suspense>
      </main>
    </>
  );
}

async function Welcome() {
  await auth.protect();
  const user = await currentUser();

  return (
    <div className="animate-rise">
      <h1 className="font-display text-4xl font-semibold tracking-tight text-balance">
        {user?.firstName ? `Welcome, ${user.firstName}` : "Welcome"}
      </h1>
      <p className="mt-3 max-w-prose text-muted">
        Your events and their seating plans will live here.
      </p>
      <Link href="/events" className={`mt-8 ${SECONDARY_BUTTON}`}>
        View events
      </Link>
    </div>
  );
}

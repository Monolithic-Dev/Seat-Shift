import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EventList, EventListSkeleton } from "@/features/events/event-list";
import { PRIMARY_BUTTON } from "@/shared/ui/button-styles";

export const metadata: Metadata = { title: "Dashboard · SeatShift" };

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Your events
        </h1>
        <Link href="/events/new" className={PRIMARY_BUTTON}>
          Create event
        </Link>
      </div>
      {/* Queries read the clock, which cannot be prerendered outside Suspense. */}
      <Suspense fallback={<EventListSkeleton />}>
        <SignedInEvents />
      </Suspense>
    </main>
  );
}

/** Layouts do not run again on every navigation, so the page checks too. */
async function SignedInEvents() {
  await auth.protect();
  return <EventList />;
}

import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EventList, EventListSkeleton } from "@/features/events/event-list";

export const metadata: Metadata = { title: "Events · SeatShift" };

export default function EventsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Events</h1>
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

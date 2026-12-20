import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EventWorkspace } from "@/features/venue/event-workspace";

export const metadata: Metadata = { title: "Event hall · SeatShift" };

export default function EventPage({ params }: PageProps<"/events/[eventId]">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<p className="p-5 text-muted">Loading the hall…</p>}>
        {params.then(({ eventId }) => (
          <SignedInEvent eventId={eventId} />
        ))}
      </Suspense>
    </main>
  );
}

async function SignedInEvent({ eventId }: { eventId: string }) {
  await auth.protect();
  return <EventWorkspace eventId={eventId} />;
}

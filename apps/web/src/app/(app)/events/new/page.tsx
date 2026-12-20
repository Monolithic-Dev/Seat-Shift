import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EventForm } from "@/features/events/event-form";

export const metadata: Metadata = { title: "Create event · SeatShift" };

export default function NewEventPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-12">
      <h1 className="font-display text-4xl font-semibold tracking-tight">
        Create event
      </h1>
      <p className="mt-3 max-w-prose text-muted">
        Describe the event and pick a starting hall. You can change all of it
        later.
      </p>
      <Suspense>
        <SignedInForm />
      </Suspense>
    </main>
  );
}

async function SignedInForm() {
  await auth.protect();
  return <EventForm />;
}

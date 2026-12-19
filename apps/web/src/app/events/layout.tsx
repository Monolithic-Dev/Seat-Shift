import { auth } from "@clerk/nextjs/server";
import { Suspense, type ReactNode } from "react";

import { ServerStateProvider } from "@/app/providers/server-state-provider";
import { AppHeader } from "@/shared/ui/app-header";

export default function EventsLayout({ children }: LayoutProps<"/events">) {
  return (
    <>
      <AppHeader />
      <Suspense>
        <SignedInState>{children}</SignedInState>
      </Suspense>
    </>
  );
}

/**
 * Keeps each user's cached events apart in the browser. The API does not read
 * this ID: until it accepts Clerk tokens, it only runs with
 * AUTH_MODE=local_bypass, where everyone shares the "local-dev" owner.
 */
async function SignedInState({ children }: { children: ReactNode }) {
  const { userId } = await auth.protect();
  return <ServerStateProvider ownerId={userId}>{children}</ServerStateProvider>;
}

import { auth } from "@clerk/nextjs/server";
import { Suspense, type ReactNode } from "react";

import { OwnerProvider } from "@/lib/query/owner";
import { AppHeader } from "@/shared/ui/app-header";

export default function EventsLayout({ children }: LayoutProps<"/events">) {
  return (
    <>
      <AppHeader />
      <Suspense>
        <SignedInOwner>{children}</SignedInOwner>
      </Suspense>
    </>
  );
}

/**
 * Keeps each user's cached events apart in the browser. The API does not read
 * this ID: until it accepts Clerk tokens, it only runs with
 * AUTH_MODE=local_bypass, where everyone shares the "local-dev" owner.
 */
async function SignedInOwner({ children }: { children: ReactNode }) {
  const { userId } = await auth.protect();
  return (
    // The key drops the last user's unsaved form state.
    <OwnerProvider key={userId} value={userId}>
      {children}
    </OwnerProvider>
  );
}

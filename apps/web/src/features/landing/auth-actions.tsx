import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/shared/ui/button-styles";

/** Sign-in buttons, or a way into the dashboard once signed in. */
export function AuthActions() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <SignedOutActions />;
  }

  return (
    <div className="flex flex-wrap gap-3">
      {/* Most visitors are signed out, so they never see a placeholder. */}
      <Suspense fallback={<SignedOutActions />}>
        <Show when="signed-out">
          <SignedOutActions />
        </Show>
        <Show when="signed-in">
          <Link href="/dashboard" className={PRIMARY_BUTTON}>
            Open dashboard
          </Link>
        </Show>
      </Suspense>
    </div>
  );
}

function SignedOutActions() {
  return (
    <>
      <Link href="/sign-in" className={PRIMARY_BUTTON}>
        Sign in
      </Link>
      <Link href="/sign-up" className={SECONDARY_BUTTON}>
        Create account
      </Link>
    </>
  );
}

export function AccountMenu() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <Link
        href="/sign-in"
        className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium hover:bg-ink/8"
      >
        Sign in
      </Link>
    );
  }

  return (
    <Suspense>
      <Show when="signed-out">
        <Link
          href="/sign-in"
          className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium hover:bg-ink/8"
        >
          Sign in
        </Link>
      </Show>
      <Show when="signed-in">
        <div className="grid size-11 place-items-center">
          <UserButton />
        </div>
      </Show>
    </Suspense>
  );
}

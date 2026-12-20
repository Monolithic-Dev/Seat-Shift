import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";

import { GuestQueryProvider, QueryProvider } from "./query-provider";

/** CSS variables, so Clerk's components follow the page's theme. */
const clerkAppearance = {
  variables: {
    colorPrimary: "var(--primary)",
    colorPrimaryForeground: "var(--on-primary)",
    colorBackground: "var(--surface)",
    colorForeground: "var(--ink)",
    colorMutedForeground: "var(--muted)",
    colorMuted: "var(--page)",
    colorNeutral: "var(--ink)",
    colorInput: "var(--surface)",
    colorInputForeground: "var(--ink)",
    colorRing: "var(--focus)",
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
    borderRadius: "0.75rem",
  },
};

/** Every app-wide provider. QueryProvider reads the user from Clerk. */
export function Providers({ children }: { children: ReactNode }) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <GuestQueryProvider>{children}</GuestQueryProvider>;
  }

  return (
    <ClerkProvider
      appearance={clerkAppearance}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      afterSignOutUrl="/"
    >
      <QueryProvider>{children}</QueryProvider>
    </ClerkProvider>
  );
}

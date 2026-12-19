import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "@/shared/ui/auth-shell";

export const metadata: Metadata = { title: "Create account · SeatShift" };

export default function SignUpPage() {
  return (
    <AuthShell>
      <Suspense>
        <SignUp />
      </Suspense>
    </AuthShell>
  );
}

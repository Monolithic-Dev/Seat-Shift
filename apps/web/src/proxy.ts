import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Keep the public guest experience runnable before a Clerk application is configured.
// Authenticated deployments always provide the publishable key and use Clerk's middleware.
export default process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ? clerkMiddleware()
  : () => NextResponse.next();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};

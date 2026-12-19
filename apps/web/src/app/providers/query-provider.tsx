"use client";

import { useAuth } from "@clerk/nextjs";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { createQueryClient } from "@/lib/query/query-client";

/** One cache for the app, emptied when the signed-in user changes. */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  const { userId } = useAuth();
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    // Undefined means Clerk is still loading, not that the user signed out.
    if (userId === undefined) return;
    if (lastUserId.current !== null && lastUserId.current !== userId) {
      client.clear();
    }
    lastUserId.current = userId;
  }, [client, userId]);

  return (
    <QueryClientProvider client={client}>
      {children}
      <ReactQueryDevtools />
    </QueryClientProvider>
  );
}

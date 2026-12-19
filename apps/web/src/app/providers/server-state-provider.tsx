"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";

import { OwnerProvider } from "@/lib/query/owner";
import { getQueryClient } from "@/lib/query/query-client";

type ServerStateProviderProps = { ownerId: string; children: ReactNode };

export function ServerStateProvider({
  ownerId,
  children,
}: ServerStateProviderProps) {
  return (
    // Query observers keep the client they mounted with, so a new owner must
    // remount the tree.
    <QueryClientProvider key={ownerId} client={getQueryClient(ownerId)}>
      <OwnerProvider value={ownerId}>{children}</OwnerProvider>
      <ReactQueryDevtools />
    </QueryClientProvider>
  );
}

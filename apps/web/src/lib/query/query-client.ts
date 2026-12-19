import { QueryClient } from "@tanstack/react-query";

import { isApiError } from "@/lib/api/client";

const MAX_READ_RETRIES = 2;
const RATE_LIMIT_COOLDOWN_MS = 10_000;

export function shouldRetryRead(failureCount: number, error: Error): boolean {
  return (
    failureCount < MAX_READ_RETRIES && isApiError(error) && error.isTransient
  );
}

/** Exponential backoff with jitter, so clients do not retry in step. */
export function readRetryDelay(failureCount: number, error: Error): number {
  const base =
    isApiError(error) && error.status === 429
      ? RATE_LIMIT_COOLDOWN_MS
      : 1_000 * 2 ** failureCount;
  return base * (1 + Math.random() / 2);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetryRead,
        retryDelay: readRetryDelay,
      },
      mutations: {
        // The user decides whether to repeat a write.
        retry: false,
        // The default pauses writes while offline and sends them later. Fail
        // straight away instead: there is no offline write queue.
        networkMode: "always",
      },
    },
  });
}

let browserCache: { ownerId: string; client: QueryClient } | undefined;

/**
 * One client per server render, and one per signed-in owner in the browser.
 * Changing owner clears the previous owner's cache.
 */
export function getQueryClient(ownerId: string): QueryClient {
  if (typeof window === "undefined") return createQueryClient();
  if (browserCache?.ownerId !== ownerId) {
    browserCache?.client.clear();
    browserCache = { ownerId, client: createQueryClient() };
  }
  return browserCache.client;
}

/** Call on sign-out, so no private data stays in memory. */
export function clearServerState(): void {
  browserCache?.client.clear();
  browserCache = undefined;
}

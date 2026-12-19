import { queryOptions, useQuery } from "@tanstack/react-query";

import { eventKeys } from "@/features/events/event-queries";
import { apiPath, apiRequest, isApiError } from "@/lib/api/client";
import type {
  EventSummaryDTO,
  SolveResultDTO,
} from "@/lib/api/generated";
import { useOwnerId } from "@/lib/query/owner";

const POLL_INTERVAL_MS = 2_000;
/** About ten seconds. After that the user checks by calling `refetch`. */
const MAX_POLLS = 5;

export const solveKeys = {
  detail: (ownerId: string, eventId: string, solveId: string) =>
    [...eventKeys.event(ownerId, eventId), "solves", solveId] as const,
};

function fetchSolve(
  eventId: string,
  solveId: string,
  signal: AbortSignal,
): Promise<SolveResultDTO> {
  return apiRequest(apiPath("events", eventId, "solves", solveId), { signal });
}

/** Polls while the solve is `RUNNING`, then keeps the final result as is. */
export function solveQuery(ownerId: string, eventId: string, solveId: string) {
  const queryKey = solveKeys.detail(ownerId, eventId, solveId);

  return queryOptions({
    queryKey,
    queryFn: async ({ client, signal }) => {
      try {
        return await fetchSolve(eventId, solveId, signal);
      } catch (error) {
        // The API answers 404 until a running solve finishes.
        const known = client.getQueryData<SolveResultDTO>(queryKey);
        const isStillRunning =
          known?.status === "RUNNING" &&
          isApiError(error) &&
          error.code === "NOT_FOUND";
        if (isStillRunning) return known;
        throw error;
      }
    },
    staleTime: ({ state }) =>
      state.data?.status === "RUNNING" ? 0 : Infinity,
    refetchInterval: ({ state }) => {
      // The first update is the RUNNING response itself.
      const polls = state.dataUpdateCount + state.errorUpdateCount - 1;
      return state.data?.status === "RUNNING" && polls < MAX_POLLS
        ? POLL_INTERVAL_MS
        : false;
    },
  });
}

export function useSolve(eventId: string, solveId: string) {
  return useQuery(solveQuery(useOwnerId(), eventId, solveId));
}

/**
 * Options can be committed only while the revision they were solved against is
 * still the latest. The server has the final say.
 */
export function isSolveCurrent(
  solve: SolveResultDTO,
  event: EventSummaryDTO,
): boolean {
  return solve.baseRevision === event.headRevision;
}

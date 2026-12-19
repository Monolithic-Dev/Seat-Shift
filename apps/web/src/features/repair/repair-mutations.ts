import { mutationOptions, useMutation } from "@tanstack/react-query";

import {
  eventDetailQuery,
  eventKeys,
  invalidateEventList,
  updateListedEvent,
} from "@/features/events/event-queries";
import { revisionKeys } from "@/features/revisions/revision-queries";
import { apiPath, apiRequest, type Idempotent } from "@/lib/api/client";
import type {
  CommitRequestDTO,
  CommitResultDTO,
  EventSummaryDTO,
  SolveRequestDTO,
  SolveResultDTO,
} from "@/lib/api/generated";
import { useOwnerId } from "@/lib/query/owner";

import { solveQuery } from "./solve-queries";

function submitSolve(
  eventId: string,
  { idempotencyKey, ...body }: Idempotent<SolveRequestDTO>,
): Promise<SolveResultDTO> {
  return apiRequest(apiPath("events", eventId, "solve"), {
    method: "POST",
    body,
    idempotencyKey,
  });
}

function commitOption(
  eventId: string,
  { idempotencyKey, ...body }: Idempotent<CommitRequestDTO>,
): Promise<CommitResultDTO> {
  return apiRequest(apiPath("events", eventId, "commit"), {
    method: "POST",
    body,
    idempotencyKey,
  });
}

/**
 * Stores the result for `useSolve` and invalidates nothing, because a solve does
 * not change the plan. It has no `mutationKey`, so `invalidateEventList` does
 * not wait for it.
 */
export function submitSolveMutation(ownerId: string, eventId: string) {
  return mutationOptions({
    mutationFn: (input: Idempotent<SolveRequestDTO>) =>
      submitSolve(eventId, input),
    onSuccess: (result, _input, _context, { client }) => {
      client.setQueryData(
        solveQuery(ownerId, eventId, result.solveId).queryKey,
        result,
      );
    },
  });
}

/**
 * Not optimistic: a new revision exists only once the server confirms it.
 * Saved revisions never change and solves are checked with `isSolveCurrent`, so
 * neither is invalidated.
 */
export function commitOptionMutation(ownerId: string, eventId: string) {
  const { queryKey: detailKey } = eventDetailQuery(ownerId, eventId);

  return mutationOptions({
    mutationKey: [...eventKeys.event(ownerId, eventId), "commit"],
    mutationFn: (input: Idempotent<CommitRequestDTO>) =>
      commitOption(eventId, input),
    onSuccess: ({ revision }, _input, _context, { client }) => {
      // A replayed commit can return a revision older than the latest one.
      const advanceHead = (event: EventSummaryDTO): EventSummaryDTO => ({
        ...event,
        headRevision: Math.max(event.headRevision, revision.revision),
      });
      client.setQueryData(
        detailKey,
        (detail) => detail && { ...detail, event: advanceHead(detail.event) },
      );
      updateListedEvent(client, ownerId, eventId, advanceHead);
    },
    // Also after a failure: a 409 means the head moved, and after a timeout the
    // commit may have been saved.
    onSettled: (_result, _error, _input, _context, { client }) => {
      void client.invalidateQueries({ queryKey: detailKey });
      void client.invalidateQueries({
        queryKey: revisionKeys.lists(ownerId, eventId),
      });
      invalidateEventList(client, ownerId);
    },
  });
}

export function useSubmitSolve(eventId: string) {
  return useMutation(submitSolveMutation(useOwnerId(), eventId));
}

export function useCommitOption(eventId: string) {
  return useMutation(commitOptionMutation(useOwnerId(), eventId));
}

import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
} from "@tanstack/react-query";

import { eventKeys } from "@/features/events/event-queries";
import { apiPath, apiRequest } from "@/lib/api/client";
import type {
  ListRevisionsParams,
  RevisionDetailDTO,
  RevisionPageDTO,
  RevisionSummaryDTO,
} from "@/lib/api/generated";
import { useOwnerId } from "@/lib/query/owner";

export const revisionKeys = {
  all: (ownerId: string, eventId: string) =>
    [...eventKeys.event(ownerId, eventId), "revisions"] as const,
  lists: (ownerId: string, eventId: string) =>
    [...revisionKeys.all(ownerId, eventId), "list"] as const,
  detail: (ownerId: string, eventId: string, revision: number) =>
    [...revisionKeys.all(ownerId, eventId), "detail", revision] as const,
};

function fetchRevisionPage(
  eventId: string,
  params: ListRevisionsParams,
  signal: AbortSignal,
): Promise<RevisionPageDTO> {
  return apiRequest(apiPath("events", eventId, "revisions"), {
    query: params,
    signal,
  });
}

function fetchRevision(
  eventId: string,
  revision: number,
  signal: AbortSignal,
): Promise<RevisionDetailDTO> {
  return apiRequest(apiPath("events", eventId, "revisions", revision), {
    signal,
  });
}

function selectRevisions(
  data: InfiniteData<RevisionPageDTO>,
): RevisionSummaryDTO[] {
  return data.pages.flatMap((page) => page.items);
}

/** The API returns an empty list, not `404`, for an event it does not know. */
export function revisionListQuery(ownerId: string, eventId: string) {
  return infiniteQueryOptions({
    queryKey: revisionKeys.lists(ownerId, eventId),
    queryFn: ({ pageParam, signal }) =>
      fetchRevisionPage(eventId, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: selectRevisions,
  });
}

export function revisionDetailQuery(
  ownerId: string,
  eventId: string,
  revision: number,
) {
  return queryOptions({
    queryKey: revisionKeys.detail(ownerId, eventId, revision),
    queryFn: ({ signal }) => fetchRevision(eventId, revision, signal),
    // A saved revision never changes.
    staleTime: Infinity,
  });
}

export function useRevisionList(eventId: string) {
  return useInfiniteQuery(revisionListQuery(useOwnerId(), eventId));
}

export function useRevision(eventId: string, revision: number) {
  return useQuery(revisionDetailQuery(useOwnerId(), eventId, revision));
}

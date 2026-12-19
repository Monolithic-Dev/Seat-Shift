import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";

import { apiPath, apiRequest } from "@/lib/api/client";
import type {
  EventDetailDTO,
  EventPageDTO,
  EventSummaryDTO,
  ListEventsParams,
} from "@/lib/api/generated";
import { useOwnerId } from "@/lib/query/owner";

/**
 * Everything about one event sits under `event(ownerId, eventId)`, including
 * its revisions and solves, so deleting an event drops one subtree.
 */
export const eventKeys = {
  all: (ownerId: string) => [ownerId, "events"] as const,
  lists: (ownerId: string) => [...eventKeys.all(ownerId), "list"] as const,
  event: (ownerId: string, eventId: string) =>
    [...eventKeys.all(ownerId), "event", eventId] as const,
  detail: (ownerId: string, eventId: string) =>
    [...eventKeys.event(ownerId, eventId), "detail"] as const,
};

function fetchEventPage(
  params: ListEventsParams,
  signal: AbortSignal,
): Promise<EventPageDTO> {
  return apiRequest(apiPath("events"), { query: params, signal });
}

function fetchEvent(
  eventId: string,
  signal: AbortSignal,
): Promise<EventDetailDTO> {
  return apiRequest(apiPath("events", eventId), { signal });
}

type EventListData = InfiniteData<EventPageDTO>;

function selectEvents(data: EventListData): EventSummaryDTO[] {
  return data.pages.flatMap((page) => page.items);
}

export function eventListQuery(ownerId: string) {
  return infiniteQueryOptions({
    queryKey: eventKeys.lists(ownerId),
    queryFn: ({ pageParam, signal }) =>
      fetchEventPage({ cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: selectEvents,
  });
}

/** `snapshot` is the draft. The saved plan is the revision at `headRevision`. */
export function eventDetailQuery(ownerId: string, eventId: string) {
  return queryOptions({
    queryKey: eventKeys.detail(ownerId, eventId),
    queryFn: ({ signal }) => fetchEvent(eventId, signal),
  });
}

export function useEventList() {
  return useInfiniteQuery(eventListQuery(useOwnerId()));
}

export function useEvent(eventId: string) {
  return useQuery(eventDetailQuery(useOwnerId(), eventId));
}

/** Changes one event in the cached list. Returning `null` removes it. */
export function updateListedEvent(
  client: QueryClient,
  ownerId: string,
  eventId: string,
  update: (event: EventSummaryDTO) => EventSummaryDTO | null,
): void {
  client.setQueriesData<EventListData>(
    { queryKey: eventKeys.lists(ownerId) },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.flatMap((event) =>
            event.eventId === eventId ? (update(event) ?? []) : event,
          ),
        })),
      },
  );
}

export function findListedEvent(
  client: QueryClient,
  ownerId: string,
  eventId: string,
): EventSummaryDTO | undefined {
  const data = client.getQueryData(eventListQuery(ownerId).queryKey);
  return data && selectEvents(data).find((event) => event.eventId === eventId);
}

/** Stores an event the server just returned, here and in the list. */
export async function storeEvent(
  client: QueryClient,
  ownerId: string,
  detail: EventDetailDTO,
): Promise<void> {
  const { queryKey } = eventDetailQuery(ownerId, detail.event.eventId);
  // A read that started before the write would land later and undo this.
  await client.cancelQueries({ queryKey });
  client.setQueryData(queryKey, detail);
  updateListedEvent(client, ownerId, detail.event.eventId, () => detail.event);
}

/**
 * Refetches the list after a write. While another write that also changes the
 * list is running, this leaves the refetch to that one, so the response cannot
 * overwrite its optimistic change. Those writes must use a `mutationKey` under
 * `eventKeys.all`.
 */
export function invalidateEventList(
  client: QueryClient,
  ownerId: string,
): void {
  const running = client.isMutating({ mutationKey: eventKeys.all(ownerId) });
  if (running <= 1) {
    void client.invalidateQueries({ queryKey: eventKeys.lists(ownerId) });
  }
}

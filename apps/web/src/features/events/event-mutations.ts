import { mutationOptions, useMutation } from "@tanstack/react-query";

import { revisionKeys } from "@/features/revisions/revision-queries";
import { apiPath, apiRequest, type Idempotent } from "@/lib/api/client";
import type {
  CreateEventDTO,
  DeleteResultDTO,
  EventDetailDTO,
  EventSummaryDTO,
  PublishDTO,
  UpdateDraftDTO,
} from "@/lib/api/generated";
import { useOwnerId } from "@/lib/query/owner";

import {
  eventDetailQuery,
  eventKeys,
  findListedEvent,
  invalidateEventList,
  storeEvent,
  updateListedEvent,
} from "./event-queries";

function createEvent({
  idempotencyKey,
  ...body
}: Idempotent<CreateEventDTO>): Promise<EventDetailDTO> {
  return apiRequest(apiPath("events"), {
    method: "POST",
    body,
    idempotencyKey,
  });
}

function saveDraft(
  eventId: string,
  body: UpdateDraftDTO,
): Promise<EventDetailDTO> {
  return apiRequest(apiPath("events", eventId, "draft"), {
    method: "PUT",
    body,
  });
}

function publishEvent(
  eventId: string,
  { idempotencyKey, ...body }: Idempotent<PublishDTO>,
): Promise<EventDetailDTO> {
  return apiRequest(apiPath("events", eventId, "publish"), {
    method: "POST",
    body,
    idempotencyKey,
  });
}

function deleteEvent(eventId: string): Promise<DeleteResultDTO> {
  return apiRequest(apiPath("events", eventId), { method: "DELETE" });
}

export function createEventMutation(ownerId: string) {
  return mutationOptions({
    mutationKey: [...eventKeys.all(ownerId), "create"],
    mutationFn: (input: Idempotent<CreateEventDTO>) => createEvent(input),
    onSuccess: (detail, _input, _context, { client }) =>
      storeEvent(client, ownerId, detail),
    onSettled: (_detail, _error, _input, _context, { client }) =>
      invalidateEventList(client, ownerId),
  });
}

/**
 * Optimistic: the saved draft shows at once and rolls back on failure.
 * `draftVersion` and `snapshotHash` keep their confirmed values until the
 * server answers, because the next save must send a version the server issued.
 */
export function saveDraftMutation(ownerId: string, eventId: string) {
  const { queryKey: detailKey } = eventDetailQuery(ownerId, eventId);

  return mutationOptions({
    mutationKey: [...eventKeys.event(ownerId, eventId), "save-draft"],
    mutationFn: (input: UpdateDraftDTO) => saveDraft(eventId, input),
    onMutate: async ({ snapshot, info, layout }, { client }) => {
      await Promise.all([
        client.cancelQueries({ queryKey: detailKey }),
        client.cancelQueries({ queryKey: eventKeys.lists(ownerId) }),
      ]);
      const previousDetail = client.getQueryData(detailKey);
      const previousSummary = findListedEvent(client, ownerId, eventId);
      // Left-out details and halls keep their saved values.
      const edit = (event: EventSummaryDTO): EventSummaryDTO => ({
        ...event,
        title: snapshot.title,
        info: info ?? event.info,
      });

      client.setQueryData(
        detailKey,
        (detail) =>
          detail && {
            ...detail,
            snapshot,
            layout: layout ?? detail.layout,
            event: edit(detail.event),
          },
      );
      updateListedEvent(client, ownerId, eventId, edit);
      return { previousDetail, previousSummary };
    },
    onSuccess: (detail, _input, _previous, { client }) =>
      storeEvent(client, ownerId, detail),
    onError: (_error, _input, previous, { client }) => {
      client.setQueryData(detailKey, previous?.previousDetail);
      updateListedEvent(
        client,
        ownerId,
        eventId,
        (event) => previous?.previousSummary ?? event,
      );
      // On a 409 someone else changed the draft, and after a timeout the save
      // may have worked. Either way, only the server knows.
      void client.invalidateQueries({ queryKey: detailKey });
    },
    onSettled: (_detail, _error, _input, _previous, { client }) =>
      invalidateEventList(client, ownerId),
  });
}

/** Not optimistic: only the server can confirm that revision 1 exists. */
export function publishEventMutation(ownerId: string, eventId: string) {
  return mutationOptions({
    mutationKey: [...eventKeys.event(ownerId, eventId), "publish"],
    mutationFn: (input: Idempotent<PublishDTO>) => publishEvent(eventId, input),
    onSuccess: async (detail, _input, _context, { client }) => {
      await storeEvent(client, ownerId, detail);
      void client.invalidateQueries({
        queryKey: revisionKeys.lists(ownerId, eventId),
      });
    },
    onError: (_error, _input, _context, { client }) => {
      void client.invalidateQueries({
        queryKey: eventKeys.detail(ownerId, eventId),
      });
    },
    onSettled: (_detail, _error, _input, _context, { client }) =>
      invalidateEventList(client, ownerId),
  });
}

/**
 * Optimistic: the list shows the event as `DELETING`, the API's own status for
 * cleanup in progress, and removes it only once the server confirms.
 */
export function deleteEventMutation(ownerId: string) {
  return mutationOptions({
    mutationKey: [...eventKeys.all(ownerId), "delete"],
    mutationFn: (eventId: string) => deleteEvent(eventId),
    onMutate: async (eventId, { client }) => {
      await client.cancelQueries({ queryKey: eventKeys.lists(ownerId) });
      const previousSummary = findListedEvent(client, ownerId, eventId);
      updateListedEvent(client, ownerId, eventId, (event) => ({
        ...event,
        status: "DELETING",
      }));
      return { previousSummary };
    },
    onSuccess: async (_result, eventId, _previous, { client }) => {
      updateListedEvent(client, ownerId, eventId, () => null);
      const queryKey = eventKeys.event(ownerId, eventId);
      await client.cancelQueries({ queryKey });
      client.removeQueries({ queryKey });
    },
    onError: (_error, eventId, previous, { client }) =>
      updateListedEvent(
        client,
        ownerId,
        eventId,
        (event) => previous?.previousSummary ?? event,
      ),
    onSettled: (_result, _error, _eventId, _previous, { client }) =>
      invalidateEventList(client, ownerId),
  });
}

export function useCreateEvent() {
  return useMutation(createEventMutation(useOwnerId()));
}

export function useSaveDraft(eventId: string) {
  return useMutation(saveDraftMutation(useOwnerId(), eventId));
}

export function usePublishEvent(eventId: string) {
  return useMutation(publishEventMutation(useOwnerId(), eventId));
}

export function useDeleteEvent() {
  return useMutation(deleteEventMutation(useOwnerId()));
}

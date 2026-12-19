"use client";

import type { EventSummaryDTO } from "@/lib/api/generated";
import { QueryError, QueryView } from "@/shared/ui/query-view";

import { useEventList } from "./event-queries";

const STATUS_LABEL: Record<EventSummaryDTO["status"], string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  DELETING: "Deleting…",
};

const updatedAtFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function EventList() {
  const events = useEventList();

  return (
    <QueryView
      query={events}
      loading={<EventListSkeleton />}
      empty={<p className="py-8">No events yet.</p>}
    >
      {(items) => (
        <>
          <ul className="divide-y divide-current/10 border-y border-current/10">
            {items.map((event) => (
              <EventRow key={event.eventId} event={event} />
            ))}
          </ul>
          {events.isFetchNextPageError ? (
            <div className="mt-4">
              <QueryError
                error={events.error}
                onRetry={() => void events.fetchNextPage()}
              />
            </div>
          ) : (
            events.hasNextPage && (
              <button
                type="button"
                onClick={() => void events.fetchNextPage()}
                disabled={events.isFetching}
                className="mt-4 rounded border border-current/30 px-3 py-1 text-sm font-medium disabled:opacity-60"
              >
                {events.isFetchingNextPage ? "Loading more…" : "Load more"}
              </button>
            )
          )}
        </>
      )}
    </QueryView>
  );
}

function EventRow({ event }: { event: EventSummaryDTO }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
      <span className="min-w-0 font-medium wrap-anywhere">{event.title}</span>
      <span className="text-sm opacity-80">
        {STATUS_LABEL[event.status]}
        {event.headRevision > 0 && ` · Revision ${event.headRevision}`}
        {" · "}
        <time dateTime={event.updatedAt}>
          {updatedAtFormat.format(new Date(event.updatedAt))}
        </time>
      </span>
    </li>
  );
}

export function EventListSkeleton() {
  return (
    <div>
      <p className="sr-only">Loading events</p>
      <div aria-hidden="true" className="space-y-3">
        {["w-2/3", "w-1/2", "w-3/5"].map((width) => (
          <div
            key={width}
            className={`h-6 rounded bg-current/10 motion-safe:animate-pulse ${width}`}
          />
        ))}
      </div>
    </div>
  );
}

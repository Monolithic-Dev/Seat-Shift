"use client";

import Link from "next/link";

import type { EventSummaryDTO } from "@/lib/api/generated";
import { SECONDARY_BUTTON } from "@/shared/ui/button-styles";
import { QueryError, QueryView } from "@/shared/ui/query-view";

import { EVENT_TYPE_LABEL, formatEventDate, STATUS_LABEL } from "./event-labels";
import { useEventList } from "./event-queries";

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
const CARD = "flex h-full min-h-48 flex-col rounded-2xl border border-line bg-surface p-5";

export function EventList() {
  const events = useEventList();

  return (
    <QueryView
      query={events}
      loading={<EventListSkeleton />}
      empty={<NoEvents />}
    >
      {(items) => (
        <>
          <ul className={GRID}>
            {items.map((event) => (
              <EventCard key={event.eventId} event={event} />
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
                className={`mt-6 disabled:opacity-60 ${SECONDARY_BUTTON}`}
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

function NoEvents() {
  return (
    <div className="rounded-2xl border border-dashed border-control px-5 py-14 text-center">
      <h2 className="text-lg font-semibold">No events yet</h2>
      <p className="mx-auto mt-2 max-w-prose text-muted">
        Create one to start from a ready-made hall or an empty one.
      </p>
      <Link href="/events/new" className={`mt-6 ${SECONDARY_BUTTON}`}>
        Create your first event
      </Link>
    </div>
  );
}

function EventCard({ event }: { event: EventSummaryDTO }) {
  const { eventId, title, status, info } = event;
  const facts = [
    EVENT_TYPE_LABEL[info.eventType],
    info.eventDate && formatEventDate(info.eventDate),
    info.expectedGuests && `${info.expectedGuests} guests expected`,
  ].filter(Boolean);
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-lg font-semibold wrap-anywhere">{title}</h2>
        <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs font-medium">
          {STATUS_LABEL[status]}
        </span>
      </div>
      <p className="mt-2 line-clamp-3 text-muted wrap-anywhere">
        {info.description || "No description"}
      </p>
      <p className="mt-auto pt-5 text-sm">{facts.join(" · ")}</p>
    </>
  );

  return (
    <li>
      {status === "DELETING" ? (
        <div className={`${CARD} opacity-60`}>{content}</div>
      ) : (
        <Link
          href={`/events/${eventId}`}
          className={`${CARD} transition-colors duration-200 hover:border-control`}
        >
          {content}
        </Link>
      )}
    </li>
  );
}

export function EventListSkeleton() {
  return (
    <div>
      <p className="sr-only">Loading events</p>
      <div aria-hidden="true" className={GRID}>
        {[1, 2, 3].map((card) => (
          <div
            key={card}
            className="h-48 rounded-2xl bg-ink/8 motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

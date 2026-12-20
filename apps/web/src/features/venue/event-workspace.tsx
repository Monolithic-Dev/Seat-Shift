"use client";

import dynamic from "next/dynamic";

import { EVENT_TYPE_LABEL, formatEventDate } from "@/features/events/event-labels";
import { useEvent } from "@/features/events/event-queries";
import { useTheme } from "@/features/theme/theme";
import type {
  EventDetailDTO,
  SnapshotDTO,
  VenueLayoutDTO,
} from "@/lib/api/generated";
import { QueryView } from "@/shared/ui/query-view";
import { SceneBoundary, supportsWebGl } from "@/shared/webgl";

import { HallDetails } from "./hall-details";
import { HallPlan } from "./hall-plan";

const HallScene = dynamic(() => import("./hall-scene"), {
  ssr: false,
  loading: () => (
    <p className="grid h-full place-items-center text-muted">
      Loading the hall…
    </p>
  ),
});

export function EventWorkspace({ eventId }: { eventId: string }) {
  return (
    <div className="p-5">
      <QueryView
        query={useEvent(eventId)}
        loading={<p className="text-muted">Loading the hall…</p>}
        empty={null}
        isEmpty={() => false}
      >
        {(detail) => <Workspace detail={detail} />}
      </QueryView>
    </div>
  );
}

function Workspace({ detail: { event, snapshot, layout } }: { detail: EventDetailDTO }) {
  const { info } = event;
  const facts = [
    EVENT_TYPE_LABEL[info.eventType],
    info.eventDate && formatEventDate(info.eventDate),
    info.startTime &&
      (info.endTime ? `${info.startTime} to ${info.endTime}` : info.startTime),
  ].filter(Boolean);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="h-[60dvh] min-h-80 overflow-hidden rounded-2xl border border-line bg-surface lg:h-[calc(100dvh-10rem)]">
        {layout ? (
          <HallView layout={layout} snapshot={snapshot} />
        ) : (
          <p className="grid h-full place-items-center p-6 text-center text-muted">
            This event does not have a hall yet.
          </p>
        )}
      </div>
      <div className="lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto">
        <h1 className="font-display text-3xl font-semibold tracking-tight wrap-anywhere">
          {event.title}
        </h1>
        <p className="mt-1 text-sm text-muted">{facts.join(" · ")}</p>
        {info.description && (
          <p className="mt-4 whitespace-pre-line wrap-anywhere">
            {info.description}
          </p>
        )}
        {layout && <HallDetails layout={layout} snapshot={snapshot} />}
      </div>
    </div>
  );
}

type HallViewProps = { layout: VenueLayoutDTO; snapshot: SnapshotDTO };

/** The hall in 3D, or from above where 3D is not available. */
function HallView({ layout, snapshot }: HallViewProps) {
  // `null` until the browser has hydrated.
  const theme = useTheme();
  if (theme === null) return null;

  const { name, width, depth } = layout.hall;
  const label = `${name}, ${width} by ${depth} metres, with ${snapshot.tables.length} tables and ${snapshot.seats.length} seats`;
  const plan = (
    <HallPlan
      layout={layout}
      seats={snapshot.seats}
      label={label}
      className="size-full p-4"
    />
  );
  if (!supportsWebGl()) return plan;
  return (
    <SceneBoundary fallback={plan}>
      <div
        role="img"
        aria-label={label}
        className="size-full cursor-grab active:cursor-grabbing"
      >
        <HallScene layout={layout} snapshot={snapshot} theme={theme} />
      </div>
    </SceneBoundary>
  );
}

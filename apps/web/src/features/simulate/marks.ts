import type { SnapshotDTO } from "@/lib/api/generated";

import { touched } from "./scenarios";
import type { Simulation } from "./use-simulation";

const GONE = "#d4492e";
const MOVED = "#f0a030";
const NEW = "#3b82d6";

type Marks = {
  seats: Map<string, string>;
  guests: Map<string, string>;
  legend: [color: string, text: string][];
};

/** Who and what a simulation touches, so the hall can point them out. */
export function markSimulation(
  { scenarios, found, option, view }: Simulation,
  snapshot: SnapshotDTO,
): Marks {
  const { seats, guests } = touched(scenarios);
  const closed = new Map([...seats].map((seatId): [string, string] => [seatId, GONE]));
  if (found && option && view === "after") {
    const hadSeat = new Set(snapshot.assignments.map((item) => item.guestId));
    return {
      seats: closed,
      guests: new Map([
        ...option.moves.map(({ guestId }): [string, string] => [guestId, MOVED]),
        ...option.assignments
          .filter((item) => !hadSeat.has(item.guestId))
          .map(({ guestId }): [string, string] => [guestId, NEW]),
      ]),
      legend: [[MOVED, "Moved"], [NEW, "New seat"], ...closedLegend(seats.size)],
    };
  }
  // Before: who leaves, and who has to find another seat.
  const leaving = new Set(
    scenarios.flatMap(({ changes }) =>
      changes.flatMap((change) => (change.type === "CANCEL" ? change.guestId : [])),
    ),
  );
  const marks = new Map<string, string>();
  for (const { guestId, seatId } of snapshot.assignments) {
    if (leaving.has(guestId)) marks.set(guestId, GONE);
    else if (seats.has(seatId) || guests.has(guestId)) marks.set(guestId, MOVED);
  }
  return {
    seats: closed,
    guests: marks,
    legend:
      marks.size + closed.size > 0
        ? [[GONE, "Cancelled or closed"], [MOVED, "Needs another seat"]]
        : [],
  };
}

const closedLegend = (closed: number): [string, string][] =>
  closed > 0 ? [[GONE, "Closed"]] : [];

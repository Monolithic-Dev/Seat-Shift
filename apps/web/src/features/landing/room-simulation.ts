import type { RoomLayout } from "./room-layout";

/** What can happen to a planned room, and the seats after optimizing for it. */

export type ScenarioId = "no-shows" | "extra-guests" | "lost-table";

/** "moved" is a guest who has a new seat, "closed" a seat nobody can use. */
export type SeatState = "guest" | "moved" | "empty" | "closed";

export type Simulation = {
  seats: SeatState[];
  /** Guests who have no seat. */
  waiting: number;
  moved: number;
  /** Tables (or rows, without tables) that nobody needs any more. */
  freed: number;
};

/** The example event fills most of the room, whatever its size. */
const INVITED_SHARE = 0.88;
const NO_SHOW_SHARE = 0.15;
const EXTRA_SHARE = 0.1;

/** Seats come in equal groups, in order: one per table, or one per row. */
function seatsPerGroup({ tables, seats }: RoomLayout): number {
  return tables.length > 0
    ? seats.length / tables.length
    : seats.filter(({ y }) => y === seats[0].y).length;
}

/** Picks `count` of the numbers below `total`, spread evenly. */
function isPicked(index: number, count: number, total: number): boolean {
  return (
    Math.floor(((index + 1) * count) / total) >
    Math.floor((index * count) / total)
  );
}

export function simulate(
  layout: RoomLayout,
  scenario: ScenarioId,
  optimized: boolean,
): Simulation {
  const total = layout.seats.length;
  const invited = Math.floor(total * INVITED_SHARE);
  const seats = layout.seats.map<SeatState>((_, seat) =>
    isPicked(seat, total - invited, total) ? "empty" : "guest",
  );
  const groupSize = seatsPerGroup(layout);

  switch (scenario) {
    case "no-shows": {
      const absent = Math.round(invited * NO_SHOW_SHARE);
      let guest = 0;
      seats.forEach((state, seat) => {
        if (state !== "guest") return;
        if (isPicked(guest, absent, invited)) seats[seat] = "empty";
        guest++;
      });
      return optimized
        ? closeGaps(seats, groupSize)
        : { seats, waiting: 0, moved: 0, freed: 0 };
    }
    case "extra-guests": {
      const extra = Math.max(1, Math.round(invited * EXTRA_SHARE));
      return seatWaiting(seats, extra, optimized);
    }
    case "lost-table": {
      // One in the middle of the room, where it hurts most.
      const first =
        Math.floor(total / groupSize / 2) * groupSize;
      let displaced = 0;
      for (let seat = first; seat < first + groupSize; seat++) {
        if (seats[seat] === "guest") displaced++;
        seats[seat] = "closed";
      }
      return seatWaiting(seats, displaced, optimized);
    }
  }
}

/** Gives waiting guests the empty seats. Nobody already seated moves. */
function seatWaiting(
  seats: SeatState[],
  waiting: number,
  optimized: boolean,
): Simulation {
  if (!optimized) return { seats, waiting, moved: 0, freed: 0 };
  let left = waiting;
  const next = seats.map<SeatState>((state) => {
    if (state !== "empty" || left === 0) return state;
    left--;
    return "moved";
  });
  return { seats: next, waiting: left, moved: waiting - left, freed: 0 };
}

/** Empties the quietest groups while the other groups have room for them. */
function closeGaps(seats: SeatState[], groupSize: number): Simulation {
  const next = [...seats];
  const groups = Array.from({ length: seats.length / groupSize }, (_, group) => {
    const first = group * groupSize;
    const guests = seats
      .slice(first, first + groupSize)
      .filter((state) => state === "guest").length;
    return { first, guests };
  }).sort((a, b) => a.guests - b.guests);

  let moved = 0;
  let freed = 0;
  let spare = seats.filter((state) => state === "empty").length;
  for (const { guests } of groups) {
    // Seats in the group being emptied do not count as spare.
    const spareElsewhere = spare - (groupSize - guests);
    if (guests > spareElsewhere - moved) break;
    spare = spareElsewhere;
    moved += guests;
    freed++;
  }

  const closing = new Set(
    groups.slice(0, freed).flatMap(({ first }) =>
      Array.from({ length: groupSize }, (_, i) => first + i),
    ),
  );
  let toSeat = moved;
  next.forEach((state, seat) => {
    if (closing.has(seat)) {
      next[seat] = "closed";
    } else if (state === "empty" && toSeat > 0) {
      next[seat] = "moved";
      toSeat--;
    }
  });
  return { seats: next, waiting: 0, moved, freed };
}

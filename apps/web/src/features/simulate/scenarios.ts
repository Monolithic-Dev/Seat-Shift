import { pairRule } from "@/features/guests/guest-settings";
import { nextId, seatsAt, type Rule } from "@/features/venue/plan";
import type { SnapshotDTO, SolveRequestDTO } from "@/lib/api/generated";
import { count } from "@/shared/text";

export type Change = SolveRequestDTO["changes"][number];
/** Something that happens at the event, as the changes the API understands. */
export type Scenario = { title: string; changes: Change[] };

/** The API accepts this many changes at once. */
export const MAX_CHANGES = 50;
export const MAX_FAMILY = 10;

/** IDs already used by the plan or by scenarios waiting to run. */
function takenIds(snapshot: SnapshotDTO, waiting: Scenario[]) {
  const changes = waiting.flatMap((scenario) => scenario.changes);
  return {
    guests: [
      ...snapshot.guests.map((guest) => guest.guestId),
      ...changes.flatMap((change) => (change.type === "ARRIVAL" ? change.guest.guestId : [])),
    ],
    rules: [
      ...snapshot.rules.map((rule) => rule.ruleId),
      ...changes.flatMap((change) => (change.type === "ADD_RULE" ? change.rule.ruleId : [])),
    ],
  };
}

type Family = { size: number; needsAccessible: boolean; together: boolean };

export function guestsArrive(
  snapshot: SnapshotDTO,
  waiting: Scenario[],
  { size, needsAccessible, together }: Family,
): Scenario {
  const taken = takenIds(snapshot, waiting);
  const family = Array.from({ length: size }, (_, i) => {
    const guestId = nextId("guest", taken.guests);
    taken.guests.push(guestId);
    return {
      guestId,
      alias: `New guest ${guestId.replace(/^\D+/, "")}`,
      needsAccessible: needsAccessible && i === 0,
    };
  });
  const rules = together
    ? family.slice(1).map(({ guestId }, i): Rule => {
        const ruleId = nextId("rule", taken.rules);
        taken.rules.push(ruleId);
        return pairRule(ruleId, "HARD_SAME", family[i].guestId, guestId);
      })
    : [];
  return {
    title: size === 1 ? "One guest arrives" : `${size} guests arrive${together ? " together" : ""}`,
    changes: [
      ...family.map((guest) => ({ type: "ARRIVAL" as const, guest })),
      ...rules.map((rule) => ({ type: "ADD_RULE" as const, rule })),
    ],
  };
}

export function guestsCancel(snapshot: SnapshotDTO, guestIds: string[]): Scenario {
  const names = snapshot.guests
    .filter((guest) => guestIds.includes(guest.guestId))
    .map((guest) => guest.alias);
  return {
    title: names.length === 1 ? `${names[0]} cancels` : `${count(names.length, "guest")} cancel`,
    changes: guestIds.map((guestId) => ({ type: "CANCEL", guestId })),
  };
}

export function tableCloses(snapshot: SnapshotDTO, tableId: string): Scenario {
  const label = snapshot.tables.find((table) => table.tableId === tableId)?.label;
  return {
    title: `${label} cannot be used`,
    changes: seatsAt({ snapshot }, tableId)
      .filter((seat) => seat.usable)
      .map(({ seatId }) => ({ type: "BLOCK_SEAT", seatId })),
  };
}

export function needsAccess(snapshot: SnapshotDTO, guestId: string): Scenario {
  const alias = snapshot.guests.find((guest) => guest.guestId === guestId)?.alias;
  return {
    title: `${alias} needs an accessible seat`,
    changes: [{ type: "SET_ACCESSIBLE", guestId, needsAccessible: true }],
  };
}

export function pairChanges(
  snapshot: SnapshotDTO,
  waiting: Scenario[],
  together: boolean,
  guestA: string,
  guestB: string,
): Scenario {
  const alias = (id: string) => snapshot.guests.find((guest) => guest.guestId === id)?.alias;
  const ruleId = nextId("rule", takenIds(snapshot, waiting).rules);
  return {
    title: `${alias(guestA)} and ${alias(guestB)} must sit ${together ? "together" : "apart"}`,
    changes: [
      {
        type: "ADD_RULE",
        rule: pairRule(ruleId, together ? "HARD_SAME" : "HARD_DIFFERENT", guestA, guestB),
      },
    ],
  };
}

/** What the waiting scenarios already touch, so none is picked twice. */
export function touched(waiting: Scenario[]) {
  const changes = waiting.flatMap((scenario) => scenario.changes);
  return {
    guests: new Set(
      changes.flatMap((change) =>
        change.type === "CANCEL" || change.type === "SET_ACCESSIBLE" ? change.guestId : [],
      ),
    ),
    seats: new Set(
      changes.flatMap((change) => (change.type === "BLOCK_SEAT" ? change.seatId : [])),
    ),
  };
}

export type ReadyMade = {
  name: string;
  /**
   * Picks guests and tables with `random`, a function like `Math.random`.
   * `null` when the plan has none to pick.
   */
  build: (
    snapshot: SnapshotDTO,
    waiting: Scenario[],
    random: () => number,
  ) => Scenario | null;
};

function pickSome<T>(items: T[], amount: number, random: () => number): T[] {
  const left = [...items];
  return Array.from({ length: Math.min(amount, left.length) }, () => {
    const [picked] = left.splice(Math.floor(random() * left.length), 1);
    return picked;
  });
}

const CANCELLED = 6;

export const READY_MADE: ReadyMade[] = [
  {
    name: "A family of five arrives",
    build: (snapshot, waiting) =>
      guestsArrive(snapshot, waiting, { size: 5, needsAccessible: true, together: true }),
  },
  {
    name: "Six guests cancel",
    build: (snapshot, waiting, random) => {
      const busy = touched(waiting).guests;
      const free = snapshot.guests.filter((guest) => !busy.has(guest.guestId));
      return free.length < CANCELLED
        ? null
        : guestsCancel(snapshot, pickSome(free, CANCELLED, random).map((guest) => guest.guestId));
    },
  },
  {
    name: "A table breaks",
    build: (snapshot, waiting, random) => {
      const busy = touched(waiting).seats;
      const taken = new Set(snapshot.assignments.map((item) => item.seatId));
      const tables = snapshot.tables.filter(({ tableId }) => {
        const seats = seatsAt({ snapshot }, tableId);
        return (
          seats.some((seat) => taken.has(seat.seatId)) &&
          seats.every((seat) => !busy.has(seat.seatId)) &&
          seats.length <= MAX_CHANGES
        );
      });
      const [table] = pickSome(tables, 1, random);
      return table ? tableCloses(snapshot, table.tableId) : null;
    },
  },
  {
    name: "A guest needs an accessible seat",
    build: (snapshot, waiting, random) => {
      const busy = touched(waiting).guests;
      const [guest] = pickSome(
        snapshot.guests.filter((item) => !item.needsAccessible && !busy.has(item.guestId)),
        1,
        random,
      );
      return guest ? needsAccess(snapshot, guest.guestId) : null;
    },
  },
];

export const countChanges = (scenarios: Scenario[]) =>
  scenarios.reduce((total, { changes }) => total + changes.length, 0);

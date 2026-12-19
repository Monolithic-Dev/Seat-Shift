/**
 * The landing page demo: a small room with made-up guests. It runs in the
 * browser and is separate from the API's solver.
 */

export const SEATS_PER_TABLE = 6;

export const TABLE_CENTERS = [
  [-3.5, -2.7],
  [3.5, -2.7],
  [0, 0],
  [-3.5, 2.7],
  [3.5, 2.7],
] as const;

export const CHAIR_DISTANCE = 1.5;

/** The guest in each seat, or null. Seat n is at table n / SEATS_PER_TABLE. */
export type Plan = readonly (string | null)[];
export type Pair = readonly [string, string];

export const INITIAL_PLAN: Plan = [
  ["Meera", "Theo", "Amara", "Kofi", null, "Sofia"],
  ["Owen", "Hana", "Luis", "Mateo", "Leila", "Arjun"],
  ["Ines", null, "Freya", "Tomas", "Nadia", "Elias"],
  ["Yuki", "Zara", null, "Felix", "Rosa", "Idris"],
  ["Jonah", "Clara", "Dev", null, "Noor", "Priya"],
].flat();

export const GUESTS: readonly string[] = INITIAL_PLAN.filter(
  (guest) => guest !== null,
);

export function tableOf(seat: number): number {
  return Math.floor(seat / SEATS_PER_TABLE);
}

/** The seat's angle around its table, and its position on the floor. */
export function seatPosition(seat: number) {
  const [tableX, tableZ] = TABLE_CENTERS[tableOf(seat)];
  const angle = ((seat % SEATS_PER_TABLE) / SEATS_PER_TABLE) * Math.PI * 2;
  return {
    angle,
    x: round(tableX + Math.sin(angle) * CHAIR_DISTANCE),
    z: round(tableZ + Math.cos(angle) * CHAIR_DISTANCE),
  };
}

/** Math.sin can differ in its last digits between the server and browser. */
export function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function neighbour(seat: number): number {
  return (
    tableOf(seat) * SEATS_PER_TABLE + ((seat + 1) % SEATS_PER_TABLE)
  );
}

export function areNeighbours(plan: Plan, [a, b]: Pair): boolean {
  const seatA = plan.indexOf(a);
  const seatB = plan.indexOf(b);
  return neighbour(seatA) === seatB || neighbour(seatB) === seatA;
}

export type Arrangement = {
  plan: Plan;
  /** Guests whose seat changed. */
  moved: readonly string[];
  /** Earlier requests that no longer hold. */
  broken: readonly Pair[];
};

/**
 * Seats two guests side by side. It tries every pair of neighbouring seats and
 * keeps as many earlier requests as it can, then moves as few guests as it can.
 */
export function seatTogether(
  plan: Plan,
  [a, b]: Pair,
  earlier: readonly Pair[] = [],
): Arrangement {
  let best: Arrangement | undefined;

  for (let seat = 0; seat < plan.length; seat++) {
    const next = neighbour(seat);
    for (const [seatA, seatB] of [
      [seat, next],
      [next, seat],
    ]) {
      for (const candidate of placeAt(plan, a, seatA, b, seatB)) {
        const arrangement: Arrangement = {
          plan: candidate,
          moved: candidate.filter(
            (guest, index): guest is string =>
              guest !== null && guest !== plan[index],
          ),
          broken: earlier.filter((pair) => !areNeighbours(candidate, pair)),
        };
        if (!best || isBetter(arrangement, best)) best = arrangement;
      }
    }
  }

  return best ?? { plan, moved: [], broken: [] };
}

function isBetter(one: Arrangement, other: Arrangement): boolean {
  return one.broken.length === other.broken.length
    ? one.moved.length < other.moved.length
    : one.broken.length < other.broken.length;
}

/** Plans with the two guests in those seats; whoever was there swaps out. */
function placeAt(
  plan: Plan,
  a: string,
  seatA: number,
  b: string,
  seatB: number,
): Plan[] {
  const displaced = [plan[seatA], plan[seatB]].filter(
    (guest) => guest !== null && guest !== a && guest !== b,
  );
  const free = [plan.indexOf(a), plan.indexOf(b)].filter(
    (seat) => seat !== seatA && seat !== seatB,
  );

  return [free, free.toReversed()].map((seats) => {
    const next = [...plan];
    for (const seat of free) next[seat] = null;
    next[seatA] = a;
    next[seatB] = b;
    displaced.forEach((guest, index) => {
      next[seats[index]] = guest;
    });
    return next;
  });
}

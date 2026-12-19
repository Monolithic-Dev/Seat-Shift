import { describe, expect, it } from "vitest";

import {
  areNeighbours,
  GUESTS,
  INITIAL_PLAN,
  seatTogether,
  type Pair,
  type Plan,
} from "./seating";

const seated = (plan: Plan) => plan.filter((guest) => guest !== null).sort();

describe("seatTogether", () => {
  it("seats any two guests side by side without losing anyone", () => {
    for (const a of GUESTS) {
      for (const b of GUESTS) {
        if (a === b) continue;
        const { plan, moved } = seatTogether(INITIAL_PLAN, [a, b]);
        expect(areNeighbours(plan, [a, b])).toBe(true);
        expect(seated(plan)).toEqual([...GUESTS].sort());
        expect(moved.length).toBeLessThanOrEqual(2);
      }
    }
  });

  it("moves nobody when the guests are already neighbours", () => {
    const { plan, moved } = seatTogether(INITIAL_PLAN, ["Meera", "Theo"]);
    expect(moved).toEqual([]);
    expect(plan).toEqual(INITIAL_PLAN);
  });

  it("treats the last and first seats at a table as neighbours", () => {
    expect(areNeighbours(INITIAL_PLAN, ["Sofia", "Meera"])).toBe(true);
    expect(areNeighbours(INITIAL_PLAN, ["Sofia", "Owen"])).toBe(false);
  });

  it("uses an empty seat before swapping anyone out", () => {
    expect(seatTogether(INITIAL_PLAN, ["Freya", "Dev"]).moved).toEqual(["Dev"]);
  });

  it("keeps earlier requests while it can", () => {
    const first: Pair = ["Meera", "Jonah"];
    const { plan } = seatTogether(INITIAL_PLAN, first);
    for (const guest of GUESTS) {
      if (first.includes(guest)) continue;
      const next = seatTogether(plan, [first[0], guest], [first]);
      expect(next.broken).toEqual([]);
      expect(areNeighbours(next.plan, first)).toBe(true);
    }
  });

  it("reports an earlier request that cannot hold", () => {
    const earlier: Pair[] = [
      ["Meera", "Theo"],
      ["Meera", "Sofia"],
    ];
    const { broken } = seatTogether(INITIAL_PLAN, ["Meera", "Jonah"], earlier);
    expect(broken).toHaveLength(1);
  });
});

import { expect, test } from "vitest";

import { makePlan } from "@/test/plan";

import { findFreeSpot, findWallSpot, isInside, listObstacles, overlaps } from "./footprint";
import { checkHall } from "./hall-checks";
import { moveObject, placeObject, setSeatCount } from "./plan";
import { TEMPLATE_IDS } from "./templates";

const box = { x: 0, z: 0, halfWidth: 2, halfDepth: 1, turn: 0 };
const circle = { x: 0, z: 0, halfWidth: 1, halfDepth: 1, turn: 0, round: true };

test.each([
  ["boxes side by side", box, { ...box, x: 4 }, false],
  ["boxes that overlap", box, { ...box, x: 3.9 }, true],
  ["a box turned out of the way", box, { ...box, x: 3.2, turn: 90 }, false],
  ["a box turned into the other", box, { ...box, z: 2.5, turn: 90 }, true],
  ["circles whose corners would touch", circle, { ...circle, x: 1.5, z: 1.5 }, false],
  ["a circle near a corner", box, { ...circle, x: 2.8, z: 1.8 }, false],
  ["a circle on an edge", box, { ...circle, x: 2.5 }, true],
])("%s", (_, a, b, expected) => {
  expect(overlaps(a, b)).toBe(expected);
  expect(overlaps(b, a)).toBe(expected);
});

test("a free spot is inside the hall and clear of everything", () => {
  const plan = makePlan(120);
  const spot = { ...box, ...findFreeSpot(plan, box) };
  expect(isInside(plan.layout.hall, spot)).toBe(true);
  expect(listObstacles(plan).some((item) => overlaps(item, spot))).toBe(false);
});

test("a new door does not cover the entrance", () => {
  const { layout } = makePlan();
  const entrance = layout.structures.find((item) => item.type === "ENTRANCE")!.placement;
  const spot = findWallSpot(makePlan(), 1.5);
  expect(Math.hypot(spot.x - entrance.x, spot.z - entrance.z)).toBeGreaterThanOrEqual(
    (entrance.width + 1.5) / 2,
  );
});

test.each(TEMPLATE_IDS)("the %s hall has nothing to warn about, at any size", (id) => {
  for (let guests = 1; guests <= 200; guests += 13) {
    expect(checkHall(makePlan(guests, id))).toEqual([]);
  }
});

test("warns about blocked exits, clashes and tables that are too small", () => {
  const plan = makePlan();
  const entrance = plan.layout.structures.find((item) => item.type === "ENTRANCE")!;
  const { x, z } = entrance.placement;
  const messages = (next: typeof plan) => checkHall(next).map((item) => item.message).join(" ");
  expect(messages(moveObject(plan, { kind: "table", id: "table-1" }, { x, z: z - 1 }))).toMatch(/blocks/);
  const other = plan.layout.tables[1].placement;
  expect(messages(moveObject(plan, { kind: "table", id: "table-1" }, other))).toMatch(/too close/);
  const table = { kind: "table", id: "table-1" } as const;
  // A table grows with its chairs, but the organizer can still make it smaller.
  const crowded = setSeatCount(plan, "table-1", 16);
  expect(messages(crowded)).not.toMatch(/too small/);
  expect(messages(placeObject(crowded, table, { width: 1.6 }))).toMatch(/too small for 16 chairs/);
});

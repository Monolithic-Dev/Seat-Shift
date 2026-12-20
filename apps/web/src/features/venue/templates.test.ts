import { describe, expect, test } from "vitest";

import type { PlacementDTO } from "@/lib/api/generated";

import { arrangeSeats, CHAIR_DEPTH } from "./table-seats";
import {
  buildHall,
  MAX_SEATS,
  MAX_TABLES,
  TEMPLATE_IDS,
  TEMPLATES,
} from "./templates";

type Box = { name: string; x: number; z: number; halfX: number; halfZ: number };

/** The floor an object covers. Templates only turn things by right angles. */
function box(name: string, spot: PlacementDTO, margin = 0): Box {
  const sideways = spot.rotationY % 180 === 90;
  const [alongX, alongZ] = sideways
    ? [spot.depth, spot.width]
    : [spot.width, spot.depth];
  return {
    name,
    x: spot.x,
    z: spot.z,
    halfX: alongX / 2 + margin,
    halfZ: alongZ / 2 + margin,
  };
}

const overlaps = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < a.halfX + b.halfX - 0.001 &&
  Math.abs(a.z - b.z) < a.halfZ + b.halfZ - 0.001;

const CASES = TEMPLATE_IDS.flatMap((id) =>
  [1, 47, null, 150, 200, 5000].map((guests) => ({ id, guests })),
);

describe.each(CASES)("$id template for $guests guests", ({ id, guests }) => {
  const { layout, seating } = buildHall(id, {
    expectedGuests: guests,
    sampleGuests: true,
  });

  test("stays within the API's limits", () => {
    expect(layout.tables.length).toBeLessThanOrEqual(MAX_TABLES);
    expect(layout.seats.length).toBeLessThanOrEqual(MAX_SEATS);
    expect(layout.seats.length).toBeLessThanOrEqual(TEMPLATES[id].maxSeats);
    expect(Math.max(layout.hall.width, layout.hall.depth)).toBeLessThan(100);
  });

  test("has a seat for every guest it can hold", () => {
    const wanted = guests ?? TEMPLATES[id].guests;
    expect(seating.guests.length).toBe(Math.min(wanted, TEMPLATES[id].maxSeats));
    expect(new Set(seating.assignments.map((a) => a.seatId)).size).toBe(
      seating.guests.length,
    );
  });

  test("places exactly the tables and seats in the plan", () => {
    expect(layout.tables.map((t) => t.tableId)).toEqual(
      seating.tables.map((t) => t.tableId),
    );
    expect(layout.seats.map((s) => s.seatId)).toEqual(
      seating.seats.map((s) => s.seatId),
    );
  });

  test("keeps everything inside and apart", () => {
    const { width, depth } = layout.hall;
    const fixed = [
      ...layout.tables.map((t) =>
        box(t.tableId, t.placement, t.shape === "ROW" ? 0 : CHAIR_DEPTH),
      ),
      ...layout.structures
        .filter((s) => s.type === "STAGE" || s.type === "DANCE_FLOOR")
        .map((s) => box(s.structureId, s.placement)),
      ...layout.services.map((s) => box(s.serviceId, s.placement)),
    ];
    for (const { name, x, z, halfX, halfZ } of fixed) {
      expect(Math.abs(x) + halfX, name).toBeLessThanOrEqual(width / 2);
      expect(Math.abs(z) + halfZ, name).toBeLessThanOrEqual(depth / 2);
    }
    const clashes = fixed.flatMap((a, i) =>
      fixed.slice(i + 1).flatMap((b) =>
        overlaps(a, b) ? `${a.name} and ${b.name}` : [],
      ),
    );
    expect(clashes).toEqual([]);
  });

  test("gives every object its own ID", () => {
    for (const ids of [
      layout.structures.map((s) => s.structureId),
      layout.services.map((s) => s.serviceId),
      layout.zones.map((z) => z.zoneId),
    ]) {
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

test("sample guests are optional", () => {
  const { seating } = buildHall("wedding", {
    expectedGuests: 40,
    sampleGuests: false,
  });
  expect(seating.guests).toEqual([]);
  expect(seating.assignments).toEqual([]);
  expect(seating.seats.length).toBeGreaterThanOrEqual(40);
});

test("sample guests who need an accessible seat have one", () => {
  const { seating } = buildHall("wedding", {
    expectedGuests: 88,
    sampleGuests: true,
  });
  const seatOf = new Map(seating.assignments.map((a) => [a.guestId, a.seatId]));
  const accessible = new Set(
    seating.seats.filter((s) => s.accessible).map((s) => s.seatId),
  );
  const needing = seating.guests.filter((g) => g.needsAccessible);
  expect(needing.length).toBeGreaterThan(0);
  expect(needing.every((g) => accessible.has(seatOf.get(g.guestId)!))).toBe(true);
});

test.each([
  ["ROUND", 1.6, 1.6, 8],
  ["RECTANGLE", 3.6, 1.2, 7],
] as const)("chairs at a %s table face it", (shape, width, depth, count) => {
  const seats = arrangeSeats({ shape, width, depth }, count);
  expect(seats).toHaveLength(count);
  for (const { x, z, rotationY } of seats) {
    const turn = (rotationY * Math.PI) / 180;
    // A step forward from the chair ends closer to the table.
    expect(
      Math.abs(z + Math.cos(turn) * 0.1) + Math.abs(x + Math.sin(turn) * 0.1),
    ).toBeLessThan(Math.abs(z) + Math.abs(x));
  }
});

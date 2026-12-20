import { describe, expect, test } from "vitest";

import { makePlan } from "@/test/plan";

import { CATALOG } from "./catalog";
import {
  addGuests,
  addObject,
  copyObject,
  editHall,
  editSeat,
  editTable,
  findObject,
  isSamePlan,
  LIMITS,
  listObjects,
  moveObject,
  placeObject,
  remove,
  removeGuests,
  seatGuest,
  seatsAt,
  setSeatCount,
  whyFull,
  type ObjectRef,
  type Plan,
} from "./plan";

const TABLE: ObjectRef = { kind: "table", id: "table-1" };
const plan = makePlan();
const round = CATALOG[0].items[0].object;
const entrance: ObjectRef = {
  kind: "structure",
  id: plan.layout.structures.find((item) => item.type === "ENTRANCE")!.structureId,
};

/** The API refuses a plan where these do not match. */
function expectConsistent({ snapshot, layout }: Plan) {
  const ids = (items: { seatId: string }[]) => items.map((item) => item.seatId).sort();
  const seats = new Set(ids(snapshot.seats));
  const guests = new Set(snapshot.guests.map((guest) => guest.guestId));
  expect(ids(layout.seats)).toEqual(ids(snapshot.seats));
  expect(layout.tables.map((table) => table.tableId).sort()).toEqual(
    snapshot.tables.map((table) => table.tableId).sort(),
  );
  for (const { seatId, guestId } of snapshot.assignments) {
    expect(seats.has(seatId) && guests.has(guestId)).toBe(true);
  }
  expect(new Set(snapshot.assignments.map((item) => item.seatId)).size).toBe(
    snapshot.assignments.length,
  );
  for (const rule of snapshot.rules) {
    const named = rule.type === "LOCK" ? [rule.guestId] : [rule.guestA, rule.guestB];
    expect(named.every((id) => guests.has(id))).toBe(true);
  }
}

describe("objects", () => {
  test("can be added from every entry in the catalog", () => {
    for (const { object } of CATALOG.flatMap((group) => group.items)) {
      const added = addObject(plan, object);
      expectConsistent(added.plan);
      expect(findObject(added.plan, added.ref)).toBeTruthy();
      expect(listObjects(added.plan)).toHaveLength(listObjects(plan).length + 1);
    }
  });

  test("never share a name", () => {
    const twice = addObject(addObject(plan, round).plan, round).plan;
    const labels = twice.snapshot.tables.map((table) => table.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  test("stay inside the hall when they move", () => {
    const { placement } = findObject(moveObject(plan, TABLE, { x: 900, z: -900 }), TABLE)!;
    expect(placement.x).toBe(plan.layout.hall.width / 2);
    expect(placement.z).toBe(-plan.layout.hall.depth / 2);
  });

  test("snap to a wall if they are doors", () => {
    const { width } = plan.layout.hall;
    const { placement } = findObject(
      moveObject(plan, entrance, { x: width / 2 - 1, z: 1 }),
      entrance,
    )!;
    expect(placement).toMatchObject({ x: width / 2, z: 1, rotationY: 90 });
  });

  test("keep doors in the walls when the hall is resized", () => {
    const wider = editHall(plan, { width: 40, depth: 40 });
    expect(findObject(wider, entrance)!.placement.z).toBe(20);
  });

  test("stay round when a round table is resized", () => {
    const { placement } = findObject(placeObject(plan, TABLE, { width: 2.4 }), TABLE)!;
    expect(placement).toMatchObject({ width: 2.4, depth: 2.4 });
  });

  test("copy with their chairs", () => {
    const [first] = seatsAt(plan, TABLE.id);
    const changed = editSeat(plan, first.seatId, { accessible: true });
    const copied = copyObject(changed, TABLE, { x: 0, z: 0 })!;
    expectConsistent(copied.plan);
    const chairs = seatsAt(copied.plan, copied.ref.id);
    expect(chairs).toHaveLength(seatsAt(plan, TABLE.id).length);
    expect(chairs[0].accessible).toBe(true);
    expect(copied.plan.snapshot.assignments).toEqual(plan.snapshot.assignments);
  });

  test("take their chairs along when they are deleted, but not the guests", () => {
    const next = remove(plan, TABLE);
    expectConsistent(next);
    expect(seatsAt(next, TABLE.id)).toEqual([]);
    expect(next.snapshot.guests).toEqual(plan.snapshot.guests);
  });

  test("cannot go past the API's limits", () => {
    const full = { ...plan, layout: { ...plan.layout, zones: Array(LIMITS.zone).fill(plan.layout.zones[0]) } };
    expect(whyFull(full, "zone")).toMatch(/up to 20/);
    expect(whyFull(plan, "zone")).toBeNull();
  });
});

describe("chairs", () => {
  test("can be added and taken away", () => {
    for (const amount of [1, 5, 12]) {
      const next = setSeatCount(plan, TABLE.id, amount);
      expectConsistent(next);
      expect(seatsAt(next, TABLE.id)).toHaveLength(amount);
    }
  });

  test("are lined up again when the table changes shape", () => {
    const long = editTable(plan, TABLE.id, { shape: "RECTANGLE" });
    expectConsistent(long);
    expect(long.layout.seats).not.toEqual(plan.layout.seats);
  });
});

describe("guests", () => {
  const [first, second] = plan.snapshot.assignments;

  test("swap when the seat is taken", () => {
    const next = seatGuest(plan, first.guestId, second.seatId);
    expectConsistent(next);
    const seatOf = (id: string) => next.snapshot.assignments.find((a) => a.guestId === id)?.seatId;
    expect([seatOf(first.guestId), seatOf(second.guestId)]).toEqual([second.seatId, first.seatId]);
  });

  test("leave their seat and rules behind when they are deleted", () => {
    const everyone = plan.snapshot.guests.map((guest) => guest.guestId);
    const next = removeGuests(plan, everyone.slice(0, 10));
    expectConsistent(next);
    expect(next.snapshot.guests).toHaveLength(everyone.length - 10);
  });

  test("stop at the limit", () => {
    const many = Array(LIMITS.guest + 5).fill({ alias: "Guest", needsAccessible: false });
    expect(addGuests(plan, many).snapshot.guests).toHaveLength(LIMITS.guest);
  });
});

test("plans are the same when only the order differs, as in the API's answers", () => {
  const { snapshot } = plan;
  const reversed = { ...plan, snapshot: { ...snapshot, seats: [...snapshot.seats].reverse() } };
  expect(isSamePlan(plan, reversed)).toBe(true);
  expect(isSamePlan(plan, remove(plan, TABLE))).toBe(false);
});

import { expect, test } from "vitest";

import { makePlan } from "@/test/plan";

import { describeSeats } from "./conditions";
import { editHall, editSeat, editTable, moveObject, seatsAt, type Plan } from "./plan";

const NOTHING = { temperature: null, draught: null, noise: null, stageView: null, crowd: null };
const plan: Plan = editHall(
  { ...makePlan(), layout: { ...makePlan().layout, zones: [] } },
  { environment: { ...NOTHING, temperature: "COLD", noise: "LOUD" } },
);
const [first, second] = seatsAt(plan, "table-1");
const seat = (next: Plan, id = first.seatId) => describeSeats(next.layout, next.snapshot).get(id)!;

test("a seat takes each condition from the closest thing that sets it", () => {
  expect(seat(plan).environment).toMatchObject({ temperature: "COLD", noise: "LOUD", crowd: null });
  const table = editTable(plan, "table-1", { environment: { ...NOTHING, temperature: "WARM" } });
  expect(seat(table).environment).toMatchObject({ temperature: "WARM", noise: "LOUD" });
  const chair = editSeat(table, first.seatId, { environment: { ...NOTHING, noise: "QUIET" } });
  expect(seat(chair).environment).toMatchObject({ temperature: "WARM", noise: "QUIET" });
  expect(seat(chair, second.seatId).environment.noise).toBe("LOUD");
  expect([...seat(chair).wishes]).toEqual(expect.arrayContaining(["WARM", "QUIET"]));
});

test("a seat is near the food only within reach of an open service", () => {
  const buffet = plan.layout.services.find((service) => service.type === "BUFFET")!;
  const near = moveObject(plan, { kind: "table", id: "table-1" }, {
    x: buffet.placement.x,
    z: buffet.placement.z - 2.5,
  });
  expect(seat(near).wishes.has("NEAR_FOOD")).toBe(true);
  const closed: Plan = {
    ...near,
    layout: {
      ...near.layout,
      services: near.layout.services.map((service) => ({ ...service, open: false })),
    },
  };
  expect(seat(closed).wishes.has("NEAR_FOOD")).toBe(false);
});

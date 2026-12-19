import { describe, expect, it } from "vitest";

import {
  layoutRoom,
  ROOM_LENGTH,
  ROOM_WIDTH,
  TEMPLATES,
  type TemplateId,
} from "./room-layout";
import { simulate, type ScenarioId, type Simulation } from "./room-simulation";

const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];
const SCENARIOS: ScenarioId[] = ["no-shows", "extra-guests", "lost-table"];

const count = ({ seats }: Simulation, state: string) =>
  seats.filter((seat) => seat === state).length;
const guests = (simulation: Simulation) =>
  count(simulation, "guest") + count(simulation, "moved") + simulation.waiting;

describe.each(TEMPLATE_IDS)("%s template", (template) => {
  const { defaults } = TEMPLATES[template];
  const rooms = [
    defaults,
    { ...defaults, width: ROOM_WIDTH.min, length: ROOM_LENGTH.min },
    { ...defaults, width: ROOM_WIDTH.max, length: ROOM_LENGTH.max },
  ].map((room) => layoutRoom({ template, ...room }));

  it.each(SCENARIOS)("keeps every guest when optimizing for %s", (scenario) => {
    for (const layout of rooms) {
      const before = simulate(layout, scenario, false);
      const after = simulate(layout, scenario, true);
      expect(guests(after)).toBe(guests(before));
      expect(after.seats).toHaveLength(layout.seats.length);
      expect(count(after, "moved")).toBe(after.moved);
      expect(after.waiting).toBeLessThanOrEqual(before.waiting);
      // Nobody waits while a seat is free.
      if (after.waiting > 0) expect(count(after, "empty")).toBe(0);
    }
  });
});

it("frees tables after no-shows", () => {
  const layout = layoutRoom({
    template: "banquet",
    ...TEMPLATES.banquet.defaults,
  });
  expect(simulate(layout, "no-shows", true).freed).toBeGreaterThan(0);
});

import { expect, test } from "vitest";

import { makePlan } from "@/test/plan";

import {
  countChanges,
  guestsArrive,
  READY_MADE,
  tableCloses,
  touched,
  type Scenario,
} from "./scenarios";

const { snapshot } = makePlan(80);
const family = { size: 3, needsAccessible: true, together: true };

test("guests arriving together get their own IDs, rules and one accessible seat", () => {
  const first = guestsArrive(snapshot, [], family);
  const second = guestsArrive(snapshot, [first], family);
  const ids = [first, second].flatMap(({ changes }) =>
    changes.map((change) =>
      change.type === "ARRIVAL" ? change.guest.guestId : change.type === "ADD_RULE" && change.rule.ruleId,
    ),
  );
  expect(new Set([...ids, ...snapshot.guests.map((guest) => guest.guestId)]).size).toBe(
    ids.length + snapshot.guests.length,
  );
  expect(first.changes.map((change) => change.type)).toEqual([
    "ARRIVAL", "ARRIVAL", "ARRIVAL", "ADD_RULE", "ADD_RULE",
  ]);
  expect(
    first.changes.filter((change) => change.type === "ARRIVAL" && change.guest.needsAccessible),
  ).toHaveLength(1);
});

test("a table closes by blocking each of its seats", () => {
  const { title, changes } = tableCloses(snapshot, "table-2");
  expect(title).toBe("Table 2 cannot be used");
  expect(changes).toHaveLength(8);
});

test("ready-made scenarios never pick the same guest or table twice", () => {
  let waiting: Scenario[] = [];
  for (let round = 0; round < 3; round++) {
    for (const { build } of READY_MADE) {
      const scenario = build(snapshot, waiting, Math.random);
      if (scenario) waiting = [...waiting, scenario];
    }
  }
  const single = waiting
    .flatMap((scenario) => scenario.changes)
    .flatMap((change) =>
      change.type === "BLOCK_SEAT" ? change.seatId
      : change.type === "CANCEL" || change.type === "SET_ACCESSIBLE" ? change.guestId
      : [],
    );
  expect(new Set(single).size).toBe(single.length);
  expect(touched(waiting).guests.size + touched(waiting).seats.size).toBe(single.length);
  expect(countChanges(waiting)).toBeGreaterThan(50);
});

test("ready-made scenarios are not offered when there is nobody to pick", () => {
  const empty = { ...snapshot, guests: [], assignments: [], rules: [], tables: [], seats: [] };
  expect(READY_MADE.map(({ build }) => build(empty, [], Math.random) !== null)).toEqual([
    true, false, false, false,
  ]);
});

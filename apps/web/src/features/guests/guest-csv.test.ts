import { expect, test } from "vitest";

import { makePlan } from "@/test/plan";

import { describeImport, importGuests, parseGuestCsv } from "./guest-csv";

test("reads names, needs, wishes and parties, in any column order", () => {
  const { guests, problems } = parseGuestCsv(
    '\uFEFFParty,Name,Accessible,Wishes\r\nPatel,"Patel, ""Asha""",yes,quiet; Near the food\r\n,Ravi,,\r\n',
  );
  expect(problems).toEqual([]);
  expect(guests).toEqual([
    { alias: 'Patel, "Asha"', needsAccessible: true, wishes: ["QUIET", "NEAR_FOOD"], party: "Patel" },
    { alias: "Ravi", needsAccessible: false, wishes: [], party: "" },
  ]);
});

test("reads a plain list of names, and semicolons from some spreadsheets", () => {
  expect(parseGuestCsv("Ada\nGrace\n").guests.map((guest) => guest.alias)).toEqual(["Ada", "Grace"]);
  expect(parseGuestCsv("name;accessible\nAda;yes").guests[0]).toMatchObject({ needsAccessible: true });
});

test("says what it could not read, with the row in the file", () => {
  const { guests, problems } = parseGuestCsv("name,accessible,wishes\n\n,yes,\nLee,maybe,flying\n");
  expect(guests).toHaveLength(1);
  expect(problems).toEqual([
    "Row 3 has no name, so it was left out.",
    'Row 4: "maybe" is not yes or no, so it was read as no.',
    'Row 4: "flying" is not a known wish, so it was left out.',
  ]);
});

test("guests in one party would like to share a table", () => {
  const plan = makePlan();
  const { guests } = parseGuestCsv("name,party\nA,Lee\nB,\nC,Lee\nD,Lee");
  const next = importGuests(plan, guests);
  const [a, , c, d] = next.snapshot.guests.slice(-4).map((guest) => guest.guestId);
  const added = next.snapshot.rules.slice(plan.snapshot.rules.length);
  expect(added.map((rule) => rule.type !== "LOCK" && [rule.type, rule.guestA, rule.guestB])).toEqual([
    ["PREFER_SAME", a, c],
    ["PREFER_SAME", c, d],
  ]);
});

test("stops at the guest limit and says so", () => {
  const plan = makePlan();
  const found = parseGuestCsv(Array.from({ length: 300 }, (_, i) => `Person ${i}`).join("\n"));
  expect(describeImport(plan, found)).toMatch(/Only 160 guests of 300/);
  expect(importGuests(plan, found.guests).snapshot.guests).toHaveLength(200);
});

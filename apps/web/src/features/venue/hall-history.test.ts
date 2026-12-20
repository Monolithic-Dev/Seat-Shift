import { expect, test } from "vitest";

import { makePlan } from "@/test/plan";

import { editorReducer, isSaved, startEditor, type EditorAction } from "./hall-history";
import { moveObject, type Plan } from "./plan";

const start = startEditor({ plan: makePlan(), version: 3 });
const run = (...actions: EditorAction[]) => actions.reduce(editorReducer, start);
const move = (x: number, tag?: string): EditorAction => ({
  type: "edit",
  change: (plan: Plan) => moveObject(plan, { kind: "table", id: "table-1" }, { x, z: 0 }),
  tag,
});

test("undoes a whole drag at once, and can redo it", () => {
  const dragged = run(move(1, "drag"), move(2, "drag"), move(3, "drag"));
  expect(dragged.past).toHaveLength(1);
  const undone = editorReducer(dragged, { type: "undo" });
  expect(undone.present).toBe(start.present);
  expect(editorReducer(undone, { type: "redo" }).present).toBe(dragged.present);
});

test("two drags of the same thing undo one by one", () => {
  expect(run(move(1, "drag"), { type: "settle" }, move(2, "drag")).past).toHaveLength(2);
});

test("a new edit after an undo forgets the undone one", () => {
  expect(run(move(1), { type: "undo" }, move(2)).future).toEqual([]);
});

test("edits made during a save still need saving", () => {
  const first = run(move(1));
  const saved = { plan: first.present, version: 4 };
  expect(isSaved(editorReducer(first, { type: "saved", saved }))).toBe(true);
  const busy = [{ type: "saving" } as const, move(2), { type: "saved", saved } as const].reduce(
    editorReducer,
    first,
  );
  expect(isSaved(busy)).toBe(false);
  expect(busy.version).toBe(4);
});

test("after a conflict, either version can be kept", () => {
  const theirs = { plan: makePlan(60), version: 9 };
  const conflict = run(move(1), { type: "conflict", theirs });
  const mine = editorReducer(conflict, { type: "keepMine" });
  expect(mine.present).toBe(conflict.present);
  expect([mine.version, isSaved(mine)]).toEqual([9, false]);
  const other = editorReducer(conflict, { type: "load", saved: theirs });
  expect([other.present, isSaved(other)]).toEqual([theirs.plan, true]);
});

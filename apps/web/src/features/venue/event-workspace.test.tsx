import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import type { OptionDTO, SolveResultDTO } from "@/lib/api/generated";
import { OwnerProvider } from "@/lib/query/owner";
import { PageTitle } from "@/shared/ui/page-title";
import { makePlan } from "@/test/plan";
import { OWNER, apiFailure, createTestClient, json, makeEvent, stubApi } from "@/test/server-state";

import { EventWorkspace } from "./event-workspace";

// jsdom has no WebGL, so these tests see the plan from above.
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.stubGlobal("matchMedia", () => new EventTarget());
});

afterEach(cleanup);

const { layout, snapshot } = makePlan();
const draft = {
  event: makeEvent({ eventId: "ev_1", title: "Garden wedding", status: "DRAFT", headRevision: 0, draftVersion: 1 }),
  snapshot,
  layout,
};

type Routes = Parameters<typeof stubApi>[0];

function open(routes: Routes) {
  const api = stubApi(routes);
  render(
    <QueryClientProvider client={createTestClient()}>
      <OwnerProvider value={OWNER}>
        <PageTitle />
        <EventWorkspace eventId="ev_1" />
      </OwnerProvider>
    </QueryClientProvider>,
  );
  const sent = (method: string) =>
    api.mock.calls
      .filter(([, init]) => init?.method === method)
      .map(([, init]) => JSON.parse(String(init?.body)));
  return { sent };
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

/** Answers a save the way the API does: the new plan, one version on. */
function savingApi(): Routes {
  let version = 1;
  return {
    "GET /events/ev_1": () => json(draft),
    "PUT /events/ev_1/draft": () => json({ ...draft, event: { ...draft.event, draftVersion: ++version } }),
  };
}

test("names the event in the header and shows what is in the hall", async () => {
  open({ "GET /events/ev_1": () => json(draft) });
  expect((await screen.findByRole("heading", { level: 1 })).textContent).toContain("Garden wedding");
  const hall = screen.getByRole("img", { name: /6 tables and 48 seats/ });
  expect(hall.querySelectorAll("circle")).toHaveLength(48);
  expect(screen.getByText("40 of 40")).toBeTruthy();
});

test("adds a table, selects it, and saves it", async () => {
  const { sent } = open(savingApi());
  await screen.findByRole("heading", { level: 1 });
  press("Round table");
  expect(screen.getByRole("heading", { name: "Table 7" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/^Across/), { target: { value: "2.5" } });
  await waitFor(() => expect(sent("PUT")).toHaveLength(1), { timeout: 3000 });
  const [saved] = sent("PUT");
  expect(saved.expectedDraftVersion).toBe(1);
  expect(saved.snapshot.tables).toHaveLength(7);
  expect(saved.layout.tables.at(-1).placement.width).toBe(2.5);

  press("Undo");
  press("Undo");
  expect(screen.queryByRole("heading", { name: "Table 7" })).toBeNull();
});

test("deletes the selected table from its settings", async () => {
  open(savingApi());
  await screen.findByRole("heading", { level: 1 });
  press("In the hall");
  press(/^Table 1/);
  press("Delete");
  expect(screen.getByRole("img", { name: /5 tables and 40 seats/ })).toBeTruthy();
});

const option: OptionDTO = {
  candidateId: "cand-1",
  solverStatus: "OPTIMAL",
  movedCount: 0,
  penalty: 0,
  verified: true,
  moves: [],
  violations: [],
  unmetWishes: [],
  assignments: snapshot.assignments,
};
const solved = {
  solveId: "solve-1",
  status: "OPTIMAL",
  baseRevision: 0,
  message: "",
  elapsedMs: 900,
  postChangeFacts: { ...snapshot, guests: snapshot.guests.slice(1) },
  options: [{ ...option, assignments: snapshot.assignments.slice(1) }],
} as unknown as SolveResultDTO;

test("tries a scenario on a draft and applies the plan that was chosen", async () => {
  const { sent } = open({ ...savingApi(), "POST /events/ev_1/solve": () => json(solved) });
  await screen.findByRole("heading", { level: 1 });
  press("Simulate");
  press("A table breaks");
  press("Find seats");
  expect(await screen.findByText("One plan found")).toBeTruthy();
  const [request] = sent("POST");
  expect(request.baseRevision).toBe(0);
  expect(request.changes).toHaveLength(8);
  expect(sent("PUT")).toEqual([]);

  press("Use this plan");
  await screen.findByText("No plan yet");
  await waitFor(() => expect(sent("PUT")).toHaveLength(1), { timeout: 3000 });
  expect(sent("PUT")[0].snapshot.guests).toHaveLength(39);
});

test("explains why no plan can work", async () => {
  const conflict = { certainty: "DIRECT", issues: [{ message: "48 guests but only 40 seats." }] };
  open({
    ...savingApi(),
    "POST /events/ev_1/solve": () =>
      json({ ...solved, status: "INFEASIBLE", options: [], postChangeFacts: null, conflict }),
  });
  await screen.findByRole("heading", { level: 1 });
  press("Simulate");
  press("Improve the seating");
  expect(await screen.findByText("48 guests but only 40 seats.")).toBeTruthy();
});

test("a published event can be simulated but not edited", async () => {
  open({
    "GET /events/ev_1": () =>
      json({ ...draft, event: makeEvent({ eventId: "ev_1", title: "Garden wedding", status: "PUBLISHED", headRevision: 2 }) }),
    "GET /events/ev_1/revisions/2": () => json({ revision: 2, snapshot, layout }),
  });
  expect(await screen.findByText(/Published, version 2/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Publish" })).toBeNull();
  press(/^Table 1/);
  const settings = within(screen.getByRole("complementary", { name: "Settings" }));
  expect(settings.getByLabelText("Name").matches(":disabled")).toBe(true);
  expect(screen.getByRole("button", { name: "Simulate" })).toBeTruthy();
});

test("says so when an event has no hall", async () => {
  open({ "GET /events/ev_1": () => json({ ...draft, layout: null }) });
  expect(await screen.findByText(/does not have a hall yet/)).toBeTruthy();
});

test("says so when the event cannot be opened", async () => {
  open({ "GET /events/ev_1": () => apiFailure(404, "NOT_FOUND") });
  expect(await screen.findByText("This event cannot be opened.")).toBeTruthy();
});

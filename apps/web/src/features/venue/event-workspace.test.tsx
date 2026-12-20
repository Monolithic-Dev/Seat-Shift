import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { OwnerProvider } from "@/lib/query/owner";
import {
  OWNER,
  apiFailure,
  createTestClient,
  json,
  makeEvent,
  stubApi,
} from "@/test/server-state";

import { EventWorkspace } from "./event-workspace";
import { buildHall } from "./templates";

// jsdom has no WebGL, so these tests see the plan from above.
vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
vi.stubGlobal("matchMedia", () => new EventTarget());

afterEach(cleanup);

function open(response: () => Response) {
  stubApi({ "GET /events/ev_1": response });
  render(
    <QueryClientProvider client={createTestClient()}>
      <OwnerProvider value={OWNER}>
        <EventWorkspace eventId="ev_1" />
      </OwnerProvider>
    </QueryClientProvider>,
  );
}

const { layout, seating } = buildHall("wedding", {
  expectedGuests: 40,
  sampleGuests: true,
});
const detail = {
  event: makeEvent({ eventId: "ev_1", title: "Garden wedding" }),
  snapshot: { schemaVersion: 1, title: "Garden wedding", ...seating },
};

test("shows the saved hall and says what is in it", async () => {
  open(() => json({ ...detail, layout }));
  expect(await screen.findByText("Garden wedding")).toBeTruthy();
  const hall = screen.getByRole("img", { name: /6 tables and 48 seats/ });
  expect(hall.querySelectorAll("circle")).toHaveLength(48);
  expect(screen.getByText("40 of 40")).toBeTruthy();
  expect(screen.getByText("Buffet, left")).toBeTruthy();
});

test("says so when an event has no hall", async () => {
  open(() => json({ ...detail, layout: null }));
  expect(await screen.findByText(/does not have a hall yet/)).toBeTruthy();
});

test("says so when the event cannot be opened", async () => {
  open(() => apiFailure(404, "NOT_FOUND"));
  expect(await screen.findByText("This event cannot be opened.")).toBeTruthy();
});

import {
  QueryClientProvider,
  onlineManager,
  type QueryClient,
} from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnerProvider } from "@/lib/query/owner";
import {
  OWNER,
  apiFailure,
  createTestClient,
  deferred,
  json,
  makeEvent,
  stubApi,
} from "@/test/server-state";

import { EventList } from "./event-list";
import { eventListQuery } from "./event-queries";

let client: QueryClient;

beforeEach(() => {
  client = createTestClient();
});
afterEach(() => {
  cleanup();
  client.clear();
  onlineManager.setOnline(true);
});

const page = (title: string, nextCursor: string | null = null) =>
  json({ items: [makeEvent({ eventId: title, title })], nextCursor });

/** Puts a list in the cache that was loaded long enough ago to be stale. */
function seedStaleList() {
  client.setQueryData(
    eventListQuery(OWNER).queryKey,
    {
      pages: [{ items: [makeEvent()], nextCursor: null }],
      pageParams: [null],
    },
    { updatedAt: Date.now() - 60_000 },
  );
}

function renderList() {
  return render(
    <QueryClientProvider client={client}>
      <OwnerProvider value={OWNER}>
        <EventList />
      </OwnerProvider>
    </QueryClientProvider>,
  );
}

test("shows loading, then the events", async () => {
  const response = deferred();
  stubApi({ "GET /events": () => response.promise });
  renderList();
  expect(screen.getByText("Loading events")).toBeTruthy();

  response.resolve(page("Team dinner"));

  expect(await screen.findByText("Team dinner")).toBeTruthy();
  expect(screen.getByText("Up to date")).toBeTruthy();
});

test("a card shows what the event is and opens its hall", async () => {
  const event = makeEvent({ eventId: "ev_9", title: "Winter wedding" });
  event.info = {
    ...event.info,
    description: "Evening reception",
    eventType: "WEDDING",
    eventDate: "2027-02-14",
    expectedGuests: 90,
  };
  stubApi({ "GET /events": () => json({ items: [event], nextCursor: null }) });
  renderList();

  const card = await screen.findByRole("link", { name: /Winter wedding/ });
  expect(card.getAttribute("href")).toBe("/events/ev_9");
  expect(card.textContent).toContain("Evening reception");
  expect(card.textContent).toMatch(/Wedding · .*14.* · 90 guests expected/);
});

test("shows an empty state", async () => {
  stubApi({ "GET /events": () => json({ items: [], nextCursor: null }) });
  renderList();
  expect(await screen.findByText("No events yet")).toBeTruthy();
});

test("shows an error with its request ID, and recovers on retry", async () => {
  let isDown = true;
  const fetchStub = stubApi({
    "GET /events": () =>
      isDown
        ? apiFailure(503, "DEPENDENCY_UNAVAILABLE")
        : page("Team dinner"),
  });
  renderList();

  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByText("Request ID: req-1")).toBeTruthy();
  expect(fetchStub).toHaveBeenCalledTimes(3);

  isDown = false;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Team dinner")).toBeTruthy();
});

test("keeps the events up during a background refetch", async () => {
  seedStaleList();
  const response = deferred();
  stubApi({ "GET /events": () => response.promise });
  renderList();

  expect(await screen.findByText("Updating…")).toBeTruthy();
  expect(screen.getByText("Team dinner")).toBeTruthy();

  response.resolve(page("Winter dinner"));
  expect(await screen.findByText("Winter dinner")).toBeTruthy();
});

test("keeps the last events when a background refetch fails", async () => {
  seedStaleList();
  stubApi({ "GET /events": () => apiFailure(503, "DEPENDENCY_UNAVAILABLE") });
  renderList();

  expect(await screen.findByText(/Could not update/)).toBeTruthy();
  expect(screen.getByText("Team dinner")).toBeTruthy();
});

test("marks invalidated data as stale and offers a refresh", async () => {
  stubApi({ "GET /events": () => page("Team dinner") });
  renderList();
  await screen.findByText("Up to date");

  await client.invalidateQueries({ refetchType: "none" });

  expect(await screen.findByText("May be out of date")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
  expect(await screen.findByText("Up to date")).toBeTruthy();
});

test("says so when offline, with and without loaded events", async () => {
  onlineManager.setOnline(false);
  stubApi({});
  const { unmount } = renderList();
  expect(await screen.findByText(/loads when you reconnect/)).toBeTruthy();
  unmount();

  client.clear();
  seedStaleList();
  renderList();
  expect(await screen.findByText(/You are offline. Showing/)).toBeTruthy();
  expect(screen.getByText("Team dinner")).toBeTruthy();
});

test("hides cached events once the session expires", async () => {
  seedStaleList();
  stubApi({ "GET /events": () => apiFailure(401, "UNAUTHENTICATED") });
  renderList();

  expect(await screen.findByText(/session has expired/)).toBeTruthy();
  expect(screen.queryByText("Team dinner")).toBeNull();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});

test("loads the next page, and keeps the first when that fails", async () => {
  const answers = [page("First", "cursor-1"), apiFailure(400, "INVALID_INPUT")];
  const fetchStub = stubApi({ "GET /events": () => answers.shift()! });
  renderList();

  fireEvent.click(await screen.findByRole("button", { name: "Load more" }));

  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByText("First")).toBeTruthy();
  expect(String(fetchStub.mock.calls[1][0])).toContain("cursor=cursor-1");
});

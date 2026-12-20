import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { CreateEventDTO } from "@/lib/api/generated";
import { OwnerProvider } from "@/lib/query/owner";
import {
  OWNER,
  apiFailure,
  createTestClient,
  json,
  makeEvent,
  stubApi,
} from "@/test/server-state";

import { EventForm } from "./event-form";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

let client: QueryClient;

beforeEach(() => {
  client = createTestClient();
  push.mockClear();
});
afterEach(() => {
  cleanup();
  client.clear();
});

const created = () =>
  json({ event: makeEvent({ eventId: "ev_1" }), snapshot: {}, layout: null });

function renderForm() {
  render(
    <QueryClientProvider client={client}>
      <OwnerProvider value={OWNER}>
        <EventForm />
      </OwnerProvider>
    </QueryClientProvider>,
  );
}

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

const submit = () =>
  fireEvent.click(screen.getByRole("button", { name: "Create event" }));

type FetchStub = ReturnType<typeof stubApi>;

const sentBody = (stub: FetchStub, call = 0): CreateEventDTO =>
  JSON.parse(String(stub.mock.calls[call][1]?.body));
const sentKey = (stub: FetchStub, call: number) =>
  new Headers(stub.mock.calls[call][1]?.headers).get("Idempotency-Key");

test("saves the details, plan and hall together, then opens the event", async () => {
  const stub = stubApi({ "POST /events": created });
  renderForm();
  fill(/^Title/, "  Garden wedding ");
  fill(/^Description/, "Evening\treception");
  fill(/^Expected guests/, "40");
  fill(/^Date/, "2027-02-14");
  fill(/^Starts/, "18:30");
  submit();

  await waitFor(() => expect(push).toHaveBeenCalledWith("/events/ev_1"));
  const { snapshot, info, layout } = sentBody(stub);
  expect(info).toEqual({
    description: "Evening reception",
    eventType: "WEDDING",
    eventDate: "2027-02-14",
    startTime: "18:30",
    endTime: null,
    expectedGuests: 40,
    templateId: "wedding",
  });
  expect(snapshot.title).toBe("Garden wedding");
  expect(snapshot.guests).toHaveLength(40);
  expect(layout?.tables).toHaveLength(snapshot.tables.length);
});

test("suggests the hall for the event type until one is picked", () => {
  stubApi({});
  renderForm();
  const isPicked = (name: RegExp) =>
    (screen.getByRole("radio", { name }) as HTMLInputElement).checked;

  fill(/^Event type/, "CONFERENCE");
  expect(isPicked(/^Conference/)).toBe(true);

  fireEvent.click(screen.getByRole("radio", { name: /^Start from scratch/ }));
  fill(/^Event type/, "WEDDING");
  expect(isPicked(/^Start from scratch/)).toBe(true);
  expect(screen.queryByLabelText(/Add sample guests/)).toBeNull();
});

test("an empty hall has nothing in it", async () => {
  const stub = stubApi({ "POST /events": created });
  renderForm();
  fill(/^Title/, "Open day");
  fill(/^Event type/, "OTHER");
  submit();

  await waitFor(() => expect(push).toHaveBeenCalled());
  const { snapshot, layout } = sentBody(stub);
  expect(snapshot).toMatchObject({ tables: [], seats: [], guests: [] });
  expect(layout).toMatchObject({ tables: [], structures: [], services: [] });
});

test("says when the hall is too small for everyone", () => {
  stubApi({});
  renderForm();
  fill(/^Expected guests/, "500");
  expect(screen.getByRole("status").textContent).toContain("200 guests");
});

test("trying again keeps the key, and changing the event does not", async () => {
  const stub = stubApi({
    "POST /events": () => apiFailure(503, "DEPENDENCY_UNAVAILABLE"),
  });
  renderForm();
  fill(/^Title/, "Team dinner");
  const submitAndFail = async (calls: number) => {
    submit();
    await waitFor(() => expect(stub).toHaveBeenCalledTimes(calls));
    await screen.findByRole("alert");
    await screen.findByRole("button", { name: "Create event" });
  };

  await submitAndFail(1);
  await submitAndFail(2);
  expect(sentKey(stub, 1)).toBe(sentKey(stub, 0));

  fill(/^Title/, "Winter dinner");
  await submitAndFail(3);
  expect(sentKey(stub, 2)).not.toBe(sentKey(stub, 1));
  expect(push).not.toHaveBeenCalled();
});

test("is empty again after leaving a submitted form", async () => {
  stubApi({ "POST /events": created });
  const { Activity } = await import("react");
  const page = (mode: "visible" | "hidden") => (
    <QueryClientProvider client={client}>
      <OwnerProvider value={OWNER}>
        <Activity mode={mode}>
          <EventForm />
        </Activity>
      </OwnerProvider>
    </QueryClientProvider>
  );
  const title = () => screen.getByLabelText(/^Title/) as HTMLInputElement;
  const { rerender } = render(page("visible"));

  fill(/^Title/, "Draft");
  rerender(page("hidden"));
  rerender(page("visible"));
  expect(title().value).toBe("Draft");

  submit();
  await waitFor(() => expect(push).toHaveBeenCalled());
  rerender(page("hidden"));
  rerender(page("visible"));
  await waitFor(() => expect(title().value).toBe(""));
  expect(screen.getByRole("button", { name: "Create event" })).toBeTruthy();
});

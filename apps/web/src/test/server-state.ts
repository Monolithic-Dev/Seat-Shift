import type { QueryClient } from "@tanstack/react-query";
import { vi } from "vitest";

import type {
  ErrorCode,
  EventDetailDTO,
  EventSummaryDTO,
  SnapshotDTO,
} from "@/lib/api/generated";
import { createQueryClient } from "@/lib/query/query-client";

export const OWNER = "owner-1";

/** The real client policy, without waiting between retries. */
export function createTestClient(): QueryClient {
  const client = createQueryClient();
  const { queries, mutations } = client.getDefaultOptions();
  client.setDefaultOptions({
    queries: { ...queries, retryDelay: 0 },
    mutations,
  });
  return client;
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

export function apiFailure(status: number, code: ErrorCode): Response {
  return json({ code, message: code, requestId: "req-1", issues: [] }, status);
}

type Handler = () => Response | Promise<Response>;

/** Answers `"GET /events"` style routes. Query strings are ignored. */
export function stubApi(routes: Record<string, Handler>) {
  const fetchStub = vi.fn<typeof fetch>(async (input, init) => {
    const { pathname } = new URL(String(input));
    const route = `${init?.method ?? "GET"} ${pathname}`;
    const handler = routes[route];
    if (!handler) throw new Error(`No stub for ${route}`);
    return handler();
  });
  vi.stubGlobal("fetch", fetchStub);
  return fetchStub;
}

/** A response the test releases when it is ready. */
export function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

export function makeEvent(
  overrides: Partial<EventSummaryDTO> = {},
): EventSummaryDTO {
  return {
    eventId: "ev_1",
    title: "Team dinner",
    status: "DRAFT",
    headRevision: 0,
    draftVersion: 1,
    updatedAt: "2026-12-19T12:00:00Z",
    info: {
      description: "",
      eventType: "OTHER",
      eventDate: null,
      startTime: null,
      endTime: null,
      expectedGuests: null,
      templateId: null,
    },
    ...overrides,
  };
}

export function makeSnapshot(title = "Team dinner"): SnapshotDTO {
  return {
    schemaVersion: 1,
    title,
    guests: [],
    tables: [{ tableId: "A", label: "Table A", capacity: 1 }],
    seats: [{ seatId: "A1", tableId: "A", accessible: false, usable: true }],
    rules: [],
    assignments: [],
  };
}

export function makeDetail(
  overrides: Partial<EventSummaryDTO> = {},
): EventDetailDTO {
  const event = makeEvent(overrides);
  return {
    event,
    snapshot: makeSnapshot(event.title),
    snapshotHash: "0".repeat(64),
    layout: null,
  };
}

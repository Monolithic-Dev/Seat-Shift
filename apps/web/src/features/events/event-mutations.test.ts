import {
  MutationObserver,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { beforeEach, expect, test, vi } from "vitest";

import { commitOptionMutation } from "@/features/repair/repair-mutations";
import { solveKeys } from "@/features/repair/solve-queries";
import { revisionKeys } from "@/features/revisions/revision-queries";
import {
  OWNER,
  apiFailure,
  createTestClient,
  deferred,
  json,
  makeDetail,
  makeEvent,
  makeSnapshot,
  stubApi,
} from "@/test/server-state";

import {
  deleteEventMutation,
  publishEventMutation,
  saveDraftMutation,
} from "./event-mutations";
import {
  eventDetailQuery,
  eventKeys,
  eventListQuery,
  findListedEvent,
} from "./event-queries";

let client: QueryClient;

const listKey = eventListQuery(OWNER).queryKey;
const detailKey = eventDetailQuery(OWNER, "ev_1").queryKey;
const revisionsKey = revisionKeys.lists(OWNER, "ev_1");
const revisionKey = revisionKeys.detail(OWNER, "ev_1", 1);
const solveKey = solveKeys.detail(OWNER, "ev_1", "sol_1");
const otherDetailKey = eventKeys.detail(OWNER, "ev_2");

beforeEach(() => {
  client = createTestClient();
  client.setQueryData(listKey, {
    pages: [
      {
        items: [makeEvent(), makeEvent({ eventId: "ev_2", title: "Gala" })],
        nextCursor: null,
      },
    ],
    pageParams: [null],
  });
  client.setQueryData(detailKey, makeDetail());
  client.setQueryData(revisionsKey, { pages: [], pageParams: [] });
  client.setQueryData(revisionKey, {});
  client.setQueryData(solveKey, {});
  client.setQueryData(otherDetailKey, makeDetail({ eventId: "ev_2" }));
});

function invalidatedKeys(): QueryKey[] {
  return client
    .getQueryCache()
    .getAll()
    .filter((query) => query.state.isInvalidated)
    .map((query) => query.queryKey);
}

const listed = (eventId = "ev_1") => findListedEvent(client, OWNER, eventId);

test("a draft save shows at once, then takes the server's answer", async () => {
  const response = deferred();
  stubApi({ "PUT /events/ev_1/draft": () => response.promise });
  const save = new MutationObserver(client, saveDraftMutation(OWNER, "ev_1"));

  const saving = save.mutate({
    expectedDraftVersion: 1,
    snapshot: makeSnapshot("Winter dinner"),
  });

  await vi.waitFor(() => expect(listed()?.title).toBe("Winter dinner"));
  expect(client.getQueryData(detailKey)).toMatchObject({
    snapshot: { title: "Winter dinner" },
    event: { title: "Winter dinner", draftVersion: 1 },
  });

  response.resolve(json(makeDetail({ title: "Winter dinner", draftVersion: 2 })));
  await saving;

  expect(client.getQueryData(detailKey)?.event.draftVersion).toBe(2);
  expect(listed()?.draftVersion).toBe(2);
  expect(invalidatedKeys()).toEqual([listKey]);
});

test("a rejected draft save rolls back and refetches the draft", async () => {
  stubApi({
    "PUT /events/ev_1/draft": () => apiFailure(409, "STALE_REVISION"),
  });
  const save = new MutationObserver(client, saveDraftMutation(OWNER, "ev_1"));

  await expect(
    save.mutate({
      expectedDraftVersion: 1,
      snapshot: makeSnapshot("Winter dinner"),
    }),
  ).rejects.toMatchObject({ code: "STALE_REVISION" });

  expect(client.getQueryData(detailKey)).toEqual(makeDetail());
  expect(listed()).toEqual(makeEvent());
  expect(invalidatedKeys()).toEqual([listKey, detailKey]);
});

test("publishing changes nothing until the server confirms", async () => {
  const response = deferred();
  const fetchStub = stubApi({
    "POST /events/ev_1/publish": () => response.promise,
  });
  const publish = new MutationObserver(
    client,
    publishEventMutation(OWNER, "ev_1"),
  );

  const publishing = publish.mutate({
    expectedDraftVersion: 1,
    idempotencyKey: "key-1",
  });

  await vi.waitFor(() => expect(fetchStub).toHaveBeenCalled());
  expect(listed()?.status).toBe("DRAFT");
  expect(fetchStub.mock.calls[0][1]?.body).toBe('{"expectedDraftVersion":1}');

  response.resolve(json(makeDetail({ status: "PUBLISHED", headRevision: 1 })));
  await publishing;

  expect(listed()).toMatchObject({ status: "PUBLISHED", headRevision: 1 });
  expect(invalidatedKeys()).toEqual([listKey, revisionsKey]);
});

test("a delete shows as deleting, then drops only that event's data", async () => {
  const response = deferred();
  stubApi({ "DELETE /events/ev_1": () => response.promise });
  const remove = new MutationObserver(client, deleteEventMutation(OWNER));

  const removing = remove.mutate("ev_1");
  await vi.waitFor(() => expect(listed()?.status).toBe("DELETING"));

  response.resolve(json({ eventId: "ev_1", status: "DELETED" }));
  await removing;

  expect(listed()).toBeUndefined();
  const remaining = client.getQueryCache().getAll();
  expect(remaining.map((query) => query.queryKey)).toEqual([
    listKey,
    otherDetailKey,
  ]);
});

test("a failed delete puts the event back", async () => {
  stubApi({
    "DELETE /events/ev_1": () => apiFailure(503, "DEPENDENCY_UNAVAILABLE"),
  });
  const remove = new MutationObserver(client, deleteEventMutation(OWNER));

  await expect(remove.mutate("ev_1")).rejects.toThrow();

  expect(listed()).toEqual(makeEvent());
  expect(client.getQueryData(detailKey)).toEqual(makeDetail());
});

test("the list refetches once the last of two deletes finishes", async () => {
  const first = deferred();
  const second = deferred();
  stubApi({
    "DELETE /events/ev_1": () => first.promise,
    "DELETE /events/ev_2": () => second.promise,
  });
  const options = deleteEventMutation(OWNER);
  const removingFirst = new MutationObserver(client, options).mutate("ev_1");
  const removingSecond = new MutationObserver(client, options).mutate("ev_2");
  await vi.waitFor(() => expect(listed("ev_2")?.status).toBe("DELETING"));

  first.resolve(json({ eventId: "ev_1", status: "DELETED" }));
  await removingFirst;
  expect(invalidatedKeys()).toEqual([]);

  second.resolve(json({ eventId: "ev_2", status: "DELETED" }));
  await removingSecond;
  expect(invalidatedKeys()).toEqual([listKey]);
});

test("a commit advances the head and leaves revisions and solves alone", async () => {
  stubApi({
    "POST /events/ev_1/commit": () =>
      json({
        eventId: "ev_1",
        revision: { revision: 2 },
        candidateId: "opt_1",
        replayed: false,
      }),
  });
  const commit = new MutationObserver(
    client,
    commitOptionMutation(OWNER, "ev_1"),
  );

  await commit.mutate({
    solveId: "sol_1",
    candidateId: "opt_1",
    expectedRevision: 1,
    idempotencyKey: "key-1",
  });

  expect(client.getQueryData(detailKey)?.event.headRevision).toBe(2);
  expect(invalidatedKeys()).toEqual([listKey, detailKey, revisionsKey]);
});

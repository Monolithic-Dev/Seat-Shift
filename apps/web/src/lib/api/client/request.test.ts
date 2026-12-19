import { afterEach, expect, test, vi } from "vitest";

import { apiFailure, stubApi } from "@/test/server-state";

import { ApiError } from "./api-error";
import { apiPath, apiRequest, setAccessTokenSource } from "./request";

afterEach(() => setAccessTokenSource(() => null));

async function failureOf(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

test("sends the token, idempotency key and JSON body", async () => {
  setAccessTokenSource(() => "token-1");
  const fetchStub = stubApi({ "POST /events": () => Response.json({}) });

  await apiRequest("/events", {
    method: "POST",
    body: { a: 1 },
    idempotencyKey: "key-1",
  });

  const init = fetchStub.mock.calls[0][1];
  const headers = new Headers(init?.headers);
  expect(headers.get("Authorization")).toBe("Bearer token-1");
  expect(headers.get("Idempotency-Key")).toBe("key-1");
  expect(init?.body).toBe('{"a":1}');
});

test("leaves empty values out of the query and encodes path segments", async () => {
  const fetchStub = stubApi({ "GET /events/a%2Fb": () => Response.json({}) });

  await apiRequest(apiPath("events", "a/b"), {
    query: { limit: 5, cursor: null },
  });

  expect(fetchStub.mock.calls[0][0]).toBe(
    "http://api.test/events/a%2Fb?limit=5",
  );
});

test("keeps the code and request ID of an API error", async () => {
  stubApi({ "GET /events": () => apiFailure(409, "STALE_REVISION") });

  const error = await failureOf(apiRequest("/events"));

  expect(error).toMatchObject({
    code: "STALE_REVISION",
    status: 409,
    requestId: "req-1",
    isTransient: false,
    isOutcomeUnknown: false,
  });
});

test("maps an API Gateway error by its status", async () => {
  stubApi({
    "GET /events": () =>
      Response.json({ message: "Unauthorized" }, { status: 401 }),
  });

  const error = await failureOf(apiRequest("/events"));

  expect(error.code).toBe("UNAUTHENTICATED");
});

test("reports a lost connection as an unknown outcome", async () => {
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));

  const error = await failureOf(apiRequest("/events"));

  expect(error).toMatchObject({
    code: "NETWORK_ERROR",
    isTransient: true,
    isOutcomeUnknown: true,
  });
});

test("rejects a successful response that is not JSON", async () => {
  stubApi({ "GET /events": () => new Response("<html>") });

  const error = await failureOf(apiRequest("/events"));

  expect(error.code).toBe("UNEXPECTED_RESPONSE");
});

test("rethrows the caller's cancellation as is", async () => {
  const controller = new AbortController();
  controller.abort();
  vi.stubGlobal("fetch", (_url: string, init: RequestInit) =>
    Promise.reject(init.signal?.reason),
  );

  const error = await apiRequest("/events", {
    signal: controller.signal,
  }).catch((reason: unknown) => reason);

  expect(error).toBe(controller.signal.reason);
});

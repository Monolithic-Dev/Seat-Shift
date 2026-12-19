import { expect, test } from "vitest";

import { ApiError, type ApiErrorCode } from "@/lib/api/client";

import {
  clearServerState,
  getQueryClient,
  readRetryDelay,
  shouldRetryRead,
} from "./query-client";

function failure(status: number | null, code: ApiErrorCode): ApiError {
  return new ApiError({ status, code, message: code });
}

test.each([
  [failure(null, "NETWORK_ERROR"), true],
  [failure(503, "DEPENDENCY_UNAVAILABLE"), true],
  [failure(429, "RATE_LIMITED"), true],
  [failure(404, "NOT_FOUND"), false],
  [failure(409, "STALE_REVISION"), false],
  [failure(500, "VERIFY_FAILED"), false],
  [new Error("bug in our code"), false],
])("retries only transient reads: %s", (error, expected) => {
  expect(shouldRetryRead(0, error)).toBe(expected);
});

test("stops after two retries", () => {
  const error = failure(503, "DEPENDENCY_UNAVAILABLE");
  expect(shouldRetryRead(1, error)).toBe(true);
  expect(shouldRetryRead(2, error)).toBe(false);
});

test("waits longer after a rate limit", () => {
  expect(
    readRetryDelay(0, failure(429, "RATE_LIMITED")),
  ).toBeGreaterThanOrEqual(10_000);
  expect(readRetryDelay(0, failure(503, "INTERNAL_ERROR"))).toBeLessThan(2_000);
});

test("keeps one client per owner and clears it when the owner changes", () => {
  const first = getQueryClient("alice");
  first.setQueryData(["alice", "events"], "private");
  expect(getQueryClient("alice")).toBe(first);

  const second = getQueryClient("bob");

  expect(second).not.toBe(first);
  expect(first.getQueryCache().getAll()).toHaveLength(0);

  second.setQueryData(["bob", "events"], "private");
  clearServerState();
  expect(second.getQueryCache().getAll()).toHaveLength(0);
});

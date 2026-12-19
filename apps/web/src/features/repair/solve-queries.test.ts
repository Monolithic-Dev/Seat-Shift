import { QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { SolveResultDTO } from "@/lib/api/generated";
import {
  OWNER,
  apiFailure,
  createTestClient,
  json,
  stubApi,
} from "@/test/server-state";

import { solveQuery } from "./solve-queries";

const running: SolveResultDTO = {
  solveId: "sol_1",
  baseRevision: 1,
  inputHash: "0".repeat(64),
  status: "RUNNING",
  options: [],
  runs: [],
  conflict: null,
  postChangeFacts: null,
  elapsedMs: 0,
  expiresAt: "2026-12-19T12:15:00Z",
  solverVersion: "pending",
  discoveredPairs: [],
  message: "",
};

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function observeRunningSolve() {
  const client = createTestClient();
  const options = solveQuery(OWNER, "ev_1", "sol_1");
  client.setQueryData(options.queryKey, running);
  const observer = new QueryObserver(client, options);
  const stop = observer.subscribe(() => {});
  return { observer, stop };
}

test("polls through 404 until the solve finishes, then stops", async () => {
  const answers = [
    apiFailure(404, "NOT_FOUND"),
    json({ ...running, status: "VERIFIED_OPTIONS" }),
  ];
  const fetchStub = stubApi({
    "GET /events/ev_1/solves/sol_1": () => answers.shift()!,
  });
  const { observer, stop } = observeRunningSolve();

  await vi.advanceTimersByTimeAsync(100);
  expect(observer.getCurrentResult()).toMatchObject({
    status: "success",
    data: { status: "RUNNING" },
  });

  await vi.advanceTimersByTimeAsync(60_000);
  expect(observer.getCurrentResult().data?.status).toBe("VERIFIED_OPTIONS");
  expect(fetchStub).toHaveBeenCalledTimes(2);
  stop();
});

test("stops polling after a bounded number of attempts", async () => {
  const fetchStub = stubApi({
    "GET /events/ev_1/solves/sol_1": () => apiFailure(404, "NOT_FOUND"),
  });
  const { observer, stop } = observeRunningSolve();

  await vi.advanceTimersByTimeAsync(60_000);

  expect(fetchStub).toHaveBeenCalledTimes(5);
  expect(observer.getCurrentResult().data?.status).toBe("RUNNING");
  stop();
});

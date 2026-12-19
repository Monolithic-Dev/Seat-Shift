import type { UseQueryResult } from "@tanstack/react-query";

import { isApiError } from "@/lib/api/client";

/**
 * How far loaded data can be trusted:
 * - `fresh`: inside its stale time.
 * - `stale`: past its stale time, with no refetch running.
 * - `refreshing`: a background refetch is running.
 * - `refresh-failed`: the last background refetch failed.
 * - `offline`: a refetch is waiting for the connection.
 */
export type Freshness =
  | "fresh"
  | "stale"
  | "refreshing"
  | "refresh-failed"
  | "offline";

export type QueryViewState<T> =
  | { kind: "loading"; isOffline: boolean }
  | { kind: "error"; error: Error }
  | { kind: "empty"; data: T; freshness: Freshness }
  | { kind: "ready"; data: T; freshness: Freshness };

/** The fields needed here, which infinite queries have too. */
export type QueryResult<T> = Pick<
  UseQueryResult<T>,
  | "data"
  | "error"
  | "fetchStatus"
  | "isRefetchError"
  | "isRefetching"
  | "isStale"
  | "refetch"
>;

/** The user may no longer see this data, so a cached copy must not stay up. */
function isAccessLost(error: Error | null): error is Error {
  return (
    isApiError(error) &&
    (error.status === 401 || error.status === 403 || error.status === 404)
  );
}

function getFreshness(query: QueryResult<unknown>): Freshness {
  if (query.fetchStatus === "paused") return "offline";
  if (query.isRefetching) return "refreshing";
  if (query.isRefetchError) return "refresh-failed";
  return query.isStale ? "stale" : "fresh";
}

function isEmptyList(data: unknown): boolean {
  return Array.isArray(data) && data.length === 0;
}

export function getQueryViewState<T>(
  query: QueryResult<T>,
  isEmpty: (data: T) => boolean = isEmptyList,
): QueryViewState<T> {
  const { data, error } = query;
  if (isAccessLost(error)) return { kind: "error", error };
  if (data === undefined) {
    return error
      ? { kind: "error", error }
      : { kind: "loading", isOffline: query.fetchStatus === "paused" };
  }
  return {
    kind: isEmpty(data) ? "empty" : "ready",
    data,
    freshness: getFreshness(query),
  };
}

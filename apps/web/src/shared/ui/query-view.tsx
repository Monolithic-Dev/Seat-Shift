import type { ReactNode } from "react";

import {
  getQueryViewState,
  type Freshness,
  type QueryResult,
} from "@/lib/query/query-view-state";

import { getErrorCopy } from "./error-copy";

const buttonClass =
  "rounded border border-current/30 px-3 py-1 text-sm font-medium hover:bg-current/5";

type QueryViewProps<T> = {
  query: QueryResult<T>;
  loading: ReactNode;
  empty: ReactNode;
  /** Defaults to an empty array. */
  isEmpty?: (data: T) => boolean;
  /** Mentions how fresh the data is only when something is wrong. */
  quiet?: boolean;
  children: (data: T) => ReactNode;
};

/** Renders every state of a query. Loaded data stays up during a refetch. */
export function QueryView<T>({
  query,
  loading,
  empty,
  isEmpty,
  quiet = false,
  children,
}: QueryViewProps<T>) {
  const state = getQueryViewState(query, isEmpty);
  const refetch = () => void query.refetch();

  switch (state.kind) {
    case "loading":
      return (
        <div aria-busy="true">
          {state.isOffline && (
            <p role="status" className="mb-3 text-sm">
              You are offline. This loads when you reconnect.
            </p>
          )}
          {loading}
        </div>
      );
    case "error":
      return <QueryError error={state.error} onRetry={refetch} />;
    case "empty":
    case "ready":
      return (
        <div>
          {(!quiet || isProblem(state.freshness)) && (
            <FreshnessNote freshness={state.freshness} onRefresh={refetch} />
          )}
          {state.kind === "empty" ? empty : children(state.data)}
        </div>
      );
  }
}

type QueryErrorProps = { error: Error; onRetry: () => void };

export function QueryError({ error, onRetry }: QueryErrorProps) {
  const { message, canRetry, requestId } = getErrorCopy(error);
  return (
    <div role="alert" className="rounded border border-red-600/40 p-4">
      <p>{message}</p>
      {requestId && (
        <p className="mt-1 font-mono text-xs opacity-70">
          Request ID: {requestId}
        </p>
      )}
      {canRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`mt-3 ${buttonClass}`}
        >
          Try again
        </button>
      )}
    </div>
  );
}

const FRESHNESS_TEXT: Record<Freshness, string> = {
  fresh: "Up to date",
  stale: "May be out of date",
  refreshing: "Updating…",
  "refresh-failed": "Could not update. Showing the last loaded data.",
  offline: "You are offline. Showing the last loaded data.",
};

const isProblem = (freshness: Freshness) =>
  freshness === "refresh-failed" || freshness === "offline";

type FreshnessNoteProps = { freshness: Freshness; onRefresh: () => void };

function FreshnessNote({ freshness, onRefresh }: FreshnessNoteProps) {
  const canRefresh = freshness === "stale" || freshness === "refresh-failed";
  return (
    <div className="mb-3 flex min-h-8 items-center gap-3 text-sm">
      {/* Screen readers hear about problems, not every routine refetch. */}
      <p aria-live={isProblem(freshness) ? "polite" : "off"}>
        {FRESHNESS_TEXT[freshness]}
      </p>
      {canRefresh && (
        <button type="button" onClick={onRefresh} className={buttonClass}>
          Refresh
        </button>
      )}
    </div>
  );
}

"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

/** A page deep in the tree names itself here, and the header shows the name. */
let title: string | null = null;
const listeners = new Set<() => void>();

function setTitle(next: string | null) {
  title = next;
  listeners.forEach((listener) => listener());
}

/** Shows a title in the header for as long as the page is on screen. */
export function usePageTitle(next: string) {
  useLayoutEffect(() => {
    setTitle(next);
    return () => setTitle(null);
  }, [next]);
}

export function PageTitle() {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => title,
    () => null,
  );
  if (!current) return null;
  return (
    <h1 className="min-w-0 truncate font-display text-lg font-semibold tracking-tight">
      <span aria-hidden className="mr-3 font-normal text-muted">
        /
      </span>
      {current}
    </h1>
  );
}

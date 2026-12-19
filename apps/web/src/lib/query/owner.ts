"use client";

import { createContext, useContext } from "react";

const OwnerContext = createContext<string | null>(null);

export const OwnerProvider = OwnerContext.Provider;

/** The signed-in user's ID. It starts every query key. */
export function useOwnerId(): string {
  const ownerId = useContext(OwnerContext);
  if (ownerId === null) {
    throw new Error("useOwnerId must be used inside ServerStateProvider.");
  }
  return ownerId;
}

"use client";

import { createContext, useContext, type ReactNode } from "react";

const OwnerContext = createContext<string | null>(null);

type OwnerProviderProps = { value: string; children: ReactNode };

export function OwnerProvider({ value, children }: OwnerProviderProps) {
  return <OwnerContext value={value}>{children}</OwnerContext>;
}

/** The signed-in user's ID. It starts every query key. */
export function useOwnerId(): string {
  const ownerId = useContext(OwnerContext);
  if (ownerId === null) {
    throw new Error("useOwnerId must be used inside OwnerProvider.");
  }
  return ownerId;
}

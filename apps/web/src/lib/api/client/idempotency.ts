/**
 * A write whose key is part of its variables, so every retry of the same user
 * action sends the same key: `mutation.mutate(mutation.variables)`.
 */
export type Idempotent<T> = T & { idempotencyKey: string };

/** Call once per user action, in the event handler that starts it. */
export function withIdempotencyKey<T extends object>(input: T): Idempotent<T> {
  return { ...input, idempotencyKey: crypto.randomUUID() };
}

import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { QueryProvider } from "./query-provider";

const auth = vi.hoisted(() => ({
  userId: undefined as string | null | undefined,
}));
vi.mock("@clerk/nextjs", () => ({ useAuth: () => auth }));

afterEach(cleanup);

let client: QueryClient;

function CaptureClient() {
  const current = useQueryClient();
  return <span ref={() => void (client = current)} />;
}

const app = () => (
  <QueryProvider>
    <CaptureClient />
  </QueryProvider>
);

function renderAs(userId: string) {
  auth.userId = undefined;
  const view = render(app());
  const changeUser = (next: string | null | undefined) => {
    auth.userId = next;
    view.rerender(app());
  };
  changeUser(userId);
  client.setQueryData([userId, "events"], "private");
  return changeUser;
}

const cached = () => client.getQueryCache().getAll().length;

test.each([
  ["signs out", null],
  ["switches account", "bob"],
])("empties the cache when the user %s", (_, next) => {
  const changeUser = renderAs("alice");
  changeUser(next);
  expect(cached()).toBe(0);
});

test("keeps the cache while Clerk reloads the same user", () => {
  const changeUser = renderAs("alice");
  changeUser(undefined);
  changeUser("alice");
  expect(cached()).toBe(1);
});

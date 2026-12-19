import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { Landing } from "./landing";

class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", StubObserver);
  // Reduced motion: the floor plan replaces the 3D room.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduced-motion"),
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
});

afterEach(cleanup);

it("seats two chosen guests together without 3D or autoplay", async () => {
  const { container } = render(<Landing actions={null} />);

  expect(container.querySelector("canvas")).toBeNull();
  expect(screen.getAllByRole("img", { name: /^Floor plan/ })).toHaveLength(2);
  expect(screen.queryByText("Pause demo")).toBeNull();

  fireEvent.change(screen.getByLabelText("Seat"), {
    target: { value: "Freya" },
  });
  fireEvent.change(screen.getByLabelText("Next to"), {
    target: { value: "Dev" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Seat together" }));

  await screen.findByText(
    "Freya and Dev now share table 3. 1 guest moved and 25 stayed put.",
  );
});

it("sizes a room, then simulates and optimizes it", () => {
  render(<Landing actions={null} />);

  fireEvent.click(screen.getByRole("radio", { name: /^Banquet/ }));
  expect(screen.getByRole("status").textContent).toMatch(/^\d+ seats\d+ tables of 8$/);
  const before = screen.getByRole("status").textContent;
  fireEvent.change(screen.getByLabelText("Room width"), {
    target: { value: "24" },
  });
  expect(screen.getByRole("status").textContent).not.toBe(before);

  fireEvent.click(screen.getByRole("radio", { name: "More guests arrive" }));
  screen.getByText(/have no seat\.$/);
  fireEvent.click(screen.getByRole("button", { name: "Optimize seats" }));
  screen.getByText(/got a new seat\. Everyone else stayed where they were\.$/);

  fireEvent.click(screen.getByRole("radio", { name: /^Theatre/ }));
  screen.getByRole("radio", { name: "A row can't be used" });
});
